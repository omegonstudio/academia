import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Role } from '@academia/shared';
import { hashPassword } from '../../lib/password.js';
import {
  buildTestApp,
  cookieFrom,
  SESSION_COOKIE,
  type TestApp,
} from '../../test/build-test-app.js';

const PASSWORD = 'marketing-admin-12';

async function sessionFor(
  fixture: TestApp,
  role: Role,
): Promise<{ cookie: string; userId: string }> {
  const userId = `user-mkt-${role.toLowerCase()}`;
  const email = `${role.toLowerCase()}-mkt@academia.test`;
  fixture.users.seed({
    id: userId,
    email,
    name: role,
    role,
    isActive: true,
    passwordHash: await hashPassword(PASSWORD),
  });
  const res = await request(fixture.app)
    .post('/auth/login')
    .send({ email, password: PASSWORD });
  expect(res.status).toBe(200);
  return {
    cookie: cookieFrom(res.headers['set-cookie'], SESSION_COOKIE)!,
    userId,
  };
}

describe('Marketing routes (DECISIONS #72)', () => {
  it('rejects ADMINISTRATIVE / TEACHER / STUDENT on admin endpoints', async () => {
    const fixture = await buildTestApp();
    const roles: Role[] = ['ADMINISTRATIVE', 'TEACHER', 'STUDENT'];
    for (const role of roles) {
      const { cookie } = await sessionFor(fixture, role);
      expect(
        (
          await request(fixture.app)
            .get('/marketing/contacts')
            .set('Cookie', cookie)
        ).status,
      ).toBe(403);
      expect(
        (
          await request(fixture.app)
            .get('/marketing/campaigns')
            .set('Cookie', cookie)
        ).status,
      ).toBe(403);
      expect(
        (
          await request(fixture.app)
            .get('/marketing/blog-posts')
            .set('Cookie', cookie)
        ).status,
      ).toBe(403);
    }
  });

  it('lets DIRECTOR manage tags and contacts', async () => {
    const fixture = await buildTestApp();
    const director = await sessionFor(fixture, 'DIRECTOR');

    const tags = await request(fixture.app)
      .get('/marketing/tags')
      .set('Cookie', director.cookie);
    expect(tags.status).toBe(200);
    expect(tags.body.tags.length).toBeGreaterThanOrEqual(7);
    expect(
      tags.body.tags.some(
        (t: { slug: string }) => t.slug === 'sindrome-del-impostor',
      ),
    ).toBe(true);
    expect(
      tags.body.tags.map((t: { slug: string }) => t.slug),
    ).toEqual(
      expect.arrayContaining(['nivel-a', 'nivel-b', 'nivel-c']),
    );

    const newsletter = tags.body.tags.find(
      (t: { slug: string }) => t.slug === 'newsletter',
    );

    const created = await request(fixture.app)
      .post('/marketing/contacts')
      .set('Cookie', director.cookie)
      .send({
        email: 'lead@example.com',
        firstName: 'Ana',
        tagIds: [newsletter.id],
      });
    expect(created.status).toBe(201);
    expect(created.body.contact.status).toBe('SUBSCRIBED');
    expect(created.body.contact.tags[0].slug).toBe('newsletter');
  });

  it('subscribe is public, idempotent, and merges tags', async () => {
    const fixture = await buildTestApp();
    // Ensure default tags exist via list
    const director = await sessionFor(fixture, 'DIRECTOR');
    await request(fixture.app)
      .get('/marketing/tags')
      .set('Cookie', director.cookie);

    const first = await request(fixture.app)
      .post('/public/marketing/subscribe')
      .send({
        email: 'profe@example.com',
        consent: true,
        tagSlug: 'sindrome-del-impostor',
      });
    expect(first.status).toBe(200);
    expect(first.body.ok).toBe(true);

    const second = await request(fixture.app)
      .post('/public/marketing/subscribe')
      .send({
        email: 'Profe@example.com',
        consent: true,
        tagSlug: 'newsletter',
      });
    expect(second.status).toBe(200);

    const list = await request(fixture.app)
      .get('/marketing/contacts')
      .set('Cookie', director.cookie);
    expect(list.status).toBe(200);
    const contact = list.body.contacts.find(
      (c: { email: string }) => c.email === 'profe@example.com',
    );
    expect(contact).toBeTruthy();
    expect(contact.tags.map((t: { slug: string }) => t.slug).sort()).toEqual([
      'newsletter',
      'sindrome-del-impostor',
    ]);
  });

  it('send campaign only emails SUBSCRIBED contacts with the tag', async () => {
    const fixture = await buildTestApp();
    const director = await sessionFor(fixture, 'DIRECTOR');

    const tagsRes = await request(fixture.app)
      .get('/marketing/tags')
      .set('Cookie', director.cookie);
    const tag = tagsRes.body.tags.find(
      (t: { slug: string }) => t.slug === 'newsletter',
    );

    await request(fixture.app)
      .post('/marketing/contacts')
      .set('Cookie', director.cookie)
      .send({ email: 'in@example.com', tagIds: [tag.id] });
    await request(fixture.app)
      .post('/marketing/contacts')
      .set('Cookie', director.cookie)
      .send({ email: 'other-tag@example.com', tagIds: [] });

    const out = await request(fixture.app)
      .post('/marketing/contacts')
      .set('Cookie', director.cookie)
      .send({ email: 'out@example.com', tagIds: [tag.id] });
    await request(fixture.app)
      .patch(`/marketing/contacts/${out.body.contact.id}`)
      .set('Cookie', director.cookie)
      .send({ status: 'UNSUBSCRIBED' });

    const campaign = await request(fixture.app)
      .post('/marketing/campaigns')
      .set('Cookie', director.cookie)
      .send({
        title: 'Novedades',
        subject: 'Hola comunidad',
        bodyText: 'Contenido de prueba',
        tagId: tag.id,
      });
    expect(campaign.status).toBe(201);

    const sent = await request(fixture.app)
      .post(`/marketing/campaigns/${campaign.body.campaign.id}/send`)
      .set('Cookie', director.cookie);
    expect(sent.status).toBe(200);
    expect(sent.body.campaign.status).toBe('SENT');
    expect(sent.body.campaign.sentCount).toBe(1);
    expect(fixture.marketingEmail.sent.map((e) => e.to)).toEqual([
      'in@example.com',
    ]);
  });

  it('blog drafts are hidden from public list; published appear', async () => {
    const fixture = await buildTestApp();
    const director = await sessionFor(fixture, 'DIRECTOR');

    const draft = await request(fixture.app)
      .post('/marketing/blog-posts')
      .set('Cookie', director.cookie)
      .send({
        slug: 'borrador-secreto',
        title: 'Borrador',
        excerpt: 'No indexar',
        bodyMarkdown: 'Texto privado',
        status: 'DRAFT',
      });
    expect(draft.status).toBe(201);

    const published = await request(fixture.app)
      .post('/marketing/blog-posts')
      .set('Cookie', director.cookie)
      .send({
        slug: 'hola-mundo',
        title: 'Hola mundo',
        excerpt: 'Primer post',
        bodyMarkdown: 'Contenido público',
        status: 'PUBLISHED',
      });
    expect(published.status).toBe(201);

    const publicList = await request(fixture.app).get('/public/blog');
    expect(publicList.status).toBe(200);
    expect(publicList.body.posts.map((p: { slug: string }) => p.slug)).toEqual(
      ['hola-mundo'],
    );

    const slugs = await request(fixture.app).get('/public/blog/slugs');
    expect(slugs.body.slugs).toEqual(['hola-mundo']);

    expect(
      (await request(fixture.app).get('/public/blog/borrador-secreto')).status,
    ).toBe(404);

    const ok = await request(fixture.app).get('/public/blog/hola-mundo');
    expect(ok.status).toBe(200);
    expect(ok.body.post.title).toBe('Hola mundo');
  });

  it('prepare-blog-post creates a DRAFT from a campaign', async () => {
    const fixture = await buildTestApp();
    const director = await sessionFor(fixture, 'DIRECTOR');

    const campaign = await request(fixture.app)
      .post('/marketing/campaigns')
      .set('Cookie', director.cookie)
      .send({
        title: 'Newsletter marzo',
        subject: 'Asunto marzo',
        bodyText: 'Cuerpo de la newsletter',
      });

    const prepared = await request(fixture.app)
      .post(
        `/marketing/campaigns/${campaign.body.campaign.id}/prepare-blog-post`,
      )
      .set('Cookie', director.cookie);
    expect(prepared.status).toBe(201);
    expect(prepared.body.post.status).toBe('DRAFT');
    expect(prepared.body.post.title).toBe('Newsletter marzo');
    expect(prepared.body.post.bodyMarkdown).toBe('Cuerpo de la newsletter');
  });

  it('export / import-template / import contacts (CSV flow)', async () => {
    const fixture = await buildTestApp();
    const director = await sessionFor(fixture, 'DIRECTOR');
    const teacher = await sessionFor(fixture, 'TEACHER');

    expect(
      (
        await request(fixture.app)
          .get('/marketing/contacts/export')
          .set('Cookie', teacher.cookie)
      ).status,
    ).toBe(403);

    await request(fixture.app)
      .post('/marketing/contacts')
      .set('Cookie', director.cookie)
      .send({ email: 'ya@example.com', firstName: 'Ya' });

    const exported = await request(fixture.app)
      .get('/marketing/contacts/export')
      .set('Cookie', director.cookie);
    expect(exported.status).toBe(200);
    expect(exported.headers['content-type']).toMatch(/text\/csv/);
    expect(exported.text).toContain('ya@example.com');
    expect(exported.text).toContain('email,firstName,status,tags');

    const template = await request(fixture.app)
      .get('/marketing/contacts/import-template')
      .set('Cookie', director.cookie);
    expect(template.status).toBe(200);
    expect(template.text).toContain('profe@example.com');

    const imported = await request(fixture.app)
      .post('/marketing/contacts/import')
      .set('Cookie', director.cookie)
      .send({
        rows: [
          {
            email: 'nuevo@import.test',
            firstName: 'Nuevo',
            tagSlugs: ['newsletter', 'nivel-a'],
          },
          {
            email: 'ya@example.com',
            firstName: 'Ya Actualizado',
            tagSlugs: ['newsletter'],
          },
        ],
      });
    expect(imported.status).toBe(200);
    expect(imported.body.created).toBe(1);
    expect(imported.body.updated).toBe(1);
    expect(imported.body.skipped).toBe(0);

    const list = await request(fixture.app)
      .get('/marketing/contacts')
      .set('Cookie', director.cookie);
    const nuevo = list.body.contacts.find(
      (c: { email: string }) => c.email === 'nuevo@import.test',
    );
    const ya = list.body.contacts.find(
      (c: { email: string }) => c.email === 'ya@example.com',
    );
    expect(nuevo?.firstName).toBe('Nuevo');
    expect(nuevo?.tags.map((t: { slug: string }) => t.slug).sort()).toEqual([
      'newsletter',
      'nivel-a',
    ]);
    expect(ya?.firstName).toBe('Ya Actualizado');
    expect(ya?.tags.some((t: { slug: string }) => t.slug === 'newsletter')).toBe(
      true,
    );
  });
});
