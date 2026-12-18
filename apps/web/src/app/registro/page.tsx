import type { Metadata } from 'next'
import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import { StudentRegistrationForm } from '@/components/public/student-registration-form'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Solicitud de inscripción',
  description:
    'Solicitá unirte a spanish2go como estudiante. El equipo evalúa tu nivel y te confirma el alta.',
  alternates: { canonical: `${site.url}/registro` },
  openGraph: {
    title: 'Solicitud de inscripción | spanish2go',
    description:
      'Completá el formulario. Un asesor evalúa tu nivel y te invita a activar tu cuenta.',
    url: `${site.url}/registro`,
    locale: site.locale,
    type: 'website',
  },
  robots: { index: true, follow: true },
}

export default function RegistroPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-5 py-8 lg:px-8">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-3"
            aria-label="spanish2go, inicio"
          >
            <BrandMark size={40} />
          </Link>
          <Link
            href="/login"
            className="text-sm font-medium text-primary underline-offset-2 hover:underline"
          >
            Ya tengo cuenta
          </Link>
        </header>
        <div className="flex flex-1 flex-col justify-center py-12">
          <p className="text-sm font-semibold text-primary">Estudiantes</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">
            Solicitud de inscripción
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
            Completá tus datos. El equipo de spanish2go evalúa tu nivel (o te
            asigna clase) y, si corresponde, te aprueba para la comunidad de
            estudiantes. Vas a recibir un email para activar tu cuenta.
          </p>
          <div className="mt-8">
            <StudentRegistrationForm />
          </div>
        </div>
      </div>
    </main>
  )
}
