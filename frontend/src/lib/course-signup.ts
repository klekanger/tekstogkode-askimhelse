/**
 * Course signup (ADR 0005): the form on /kurs posts here. The signup is checked against the course in Sanity
 * and sent by email through SMTP2GO, to the clinic and as a confirmation to the participant. Nothing is stored.
 */
import {z} from 'astro/zod'
import {sanityClient} from 'sanity:client'
import {COURSE_SIGNUP_QUERY} from '../sanity/lib/queries'
import type {COURSE_SIGNUP_QUERY_RESULT} from '../sanity/sanity.types'
import {firstName, formatLongDate, todayInNorway} from './format'
import {formatPhone} from './navigation'

/** The form's field names, shared with CourseSignupForm.astro. */
export const FIELDS = {
  course: 'course',
  group: 'group',
  name: 'name',
  email: 'email',
  phone: 'phone',
  note: 'note',
  consent: 'consent',
  /** Honeypot: hidden from people, filled in by bots. */
  trap: 'website',
} as const

export const NOTE_MAX = 1000

/** Newlines are stripped so nothing typed can break the email's subject line. */
const oneLine = (max: number, message: string) =>
  z
    .string()
    .transform((v) => v.replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(1, message).max(max, message))

const signupSchema = z.object({
  course: z.string().min(1).max(100),
  group: z.string().min(1, 'Velg en kursgruppe.').max(100),
  name: oneLine(120, 'Skriv inn fullt navn.'),
  email: z.string().trim().pipe(z.email('Skriv inn en gyldig e-postadresse.').max(200)),
  phone: oneLine(30, 'Skriv inn mobilnummeret ditt.').refine((v) => {
    const digits = v.replace(/\D/g, '')
    return /^[+\d\s().-]+$/.test(v) && digits.length >= 8 && digits.length <= 15
  }, 'Skriv inn et gyldig mobilnummer.'),
  note: z.string().trim().max(NOTE_MAX, `Merknaden kan være på høyst ${NOTE_MAX} tegn.`),
  consent: z.literal('ja', 'Du må godta at vi bruker opplysningene for å administrere kurset.'),
})

type Signup = z.infer<typeof signupSchema>

export type SignupResult =
  | {ok: true; status: 200; waitlist: boolean; title: string; text: string; summary: string}
  | {ok: false; status: 400 | 409 | 500 | 502; title: string; text: string; errors: string[]}

export interface Email {
  to: string
  replyTo: string
  subject: string
  text: string
}

type Course = NonNullable<COURSE_SIGNUP_QUERY_RESULT['course']>
type Session = NonNullable<Course['sessions']>[number]
type Settings = COURSE_SIGNUP_QUERY_RESULT['settings']

const groupLabel = (s: Session) => [s.schedule, s.instructor?.name && `med ${firstName(s.instructor.name)}`].filter(Boolean).join(' · ')
const startLabel = (s: Session) => (s.startDate ? `Oppstart ${formatLongDate(s.startDate)}` : (s.startNote ?? ''))

/** The two emails for one signup: to the clinic (replies go to the participant) and a confirmation (replies go to the clinic). */
export function composeEmails(signup: Signup, course: Course, session: Session, settings: Settings, recipient: string): Email[] {
  const waitlist = Boolean(session.fullyBooked)
  const clinic = settings?.title || 'Askim Helse'
  const group = groupLabel(session)
  const start = startLabel(session)
  const address = settings?.address?.street ? `${settings.address.street}, ${settings.address.city ?? ''}`.replace(/, $/, '') : ''
  const phone = settings?.phone ? formatPhone(settings.phone) : ''

  const toClinic: Email = {
    to: recipient,
    replyTo: signup.email,
    subject: `${waitlist ? 'Venteliste' : 'Påmelding'}: ${course.title}${session.schedule ? ` – ${session.schedule}` : ''}`,
    text: [
      waitlist
        ? `${signup.name} vil stå på venteliste til ${course.title}. Gruppen er merket fullbooket.`
        : `${signup.name} har meldt seg på ${course.title}.`,
      '',
      `Gruppe: ${group || '–'}`,
      start || null,
      '',
      `Navn: ${signup.name}`,
      `E-post: ${signup.email}`,
      `Mobil: ${signup.phone}`,
      signup.note ? `\nMerknad:\n${signup.note}` : null,
      '',
      `Svar på denne e-posten for å svare ${firstName(signup.name)} direkte.`,
      'Påmeldingen er ikke lagret noe annet sted enn i denne e-posten.',
    ]
      .filter((line) => line !== null)
      .join('\n'),
  }

  const confirmation: Email = {
    to: signup.email,
    replyTo: recipient,
    subject: waitlist ? `Du står på ventelisten til ${course.title}` : `Påmelding til ${course.title}`,
    text: [
      `Hei ${firstName(signup.name)}!`,
      '',
      waitlist
        ? `Takk! Gruppen er full, så vi har satt deg på ventelisten til ${course.title}. Vi tar kontakt hvis det blir ledig plass.`
        : `Takk for påmeldingen til ${course.title}. Vi tar kontakt hvis det er noe du trenger å vite før oppstart.`,
      '',
      `Gruppe: ${group || '–'}`,
      start || null,
      address ? `Sted: ${address}` : null,
      '',
      `Har du spørsmål, eller vil du melde deg av, svar på denne e-posten${phone ? ` eller ring oss på ${phone}` : ''}.`,
      '',
      `Hilsen ${clinic}`,
    ]
      .filter((line) => line !== null)
      .join('\n'),
  }

  return [toClinic, confirmation]
}

/** Sends one email through SMTP2GO's HTTP API. Without an API key in development, the email is logged instead. */
export async function sendEmail(email: Email): Promise<void> {
  const apiKey = import.meta.env.SMTP2GO_API_KEY
  const sender = import.meta.env.SIGNUP_FROM_EMAIL
  if (!apiKey || !sender) {
    if (import.meta.env.DEV) {
      console.info('[course-signup] SMTP2GO_API_KEY or SIGNUP_FROM_EMAIL is missing, so the email was not sent:\n', email)
      return
    }
    throw new Error('SMTP2GO_API_KEY and SIGNUP_FROM_EMAIL must be set.')
  }

  const response = await fetch('https://api.smtp2go.com/v3/email/send', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Accept: 'application/json', 'X-Smtp2go-Api-Key': apiKey},
    body: JSON.stringify({
      sender,
      to: [email.to],
      subject: email.subject,
      text_body: email.text,
      custom_headers: [{header: 'Reply-To', value: email.replyTo}],
    }),
    signal: AbortSignal.timeout(10_000),
  })
  const body = (await response.json().catch(() => null)) as {data?: {succeeded?: number; error?: string}} | null
  if (!response.ok || body?.data?.succeeded !== 1) {
    throw new Error(`SMTP2GO refused the email (${response.status}): ${body?.data?.error ?? 'no details'}`)
  }
}

function failure(status: 400 | 409 | 500 | 502, text: string, errors: string[] = []): SignupResult {
  return {ok: false, status, title: 'Påmeldingen ble ikke sendt', text, errors}
}

/** Validates a posted form, checks it against Sanity and sends the emails. */
export async function handleSignup(form: FormData, send: (email: Email) => Promise<void> = sendEmail): Promise<SignupResult> {
  const field = (name: string) => {
    const value = form.get(name)
    return typeof value === 'string' ? value : ''
  }

  // A bot filled in the hidden field. Answer as if it worked, so it learns nothing.
  if (field(FIELDS.trap)) {
    return {ok: true, status: 200, waitlist: false, title: 'Takk, du er påmeldt!', text: 'Du får en bekreftelse på e-post.', summary: ''}
  }

  const {course, settings} = await sanityClient.fetch<COURSE_SIGNUP_QUERY_RESULT>(
    COURSE_SIGNUP_QUERY,
    {id: field(FIELDS.course)},
    {perspective: 'published', useCdn: false},
  )
  const contact = [settings?.phone && `ring ${formatPhone(settings.phone)}`, settings?.email && `send e-post til ${settings.email}`]
    .filter(Boolean)
    .join(' eller ')
  const tryAgain = `Prøv igjen${contact ? `, eller ${contact}` : ''}.`

  const parsed = signupSchema.safeParse({
    course: field(FIELDS.course),
    group: field(FIELDS.group),
    name: field(FIELDS.name),
    email: field(FIELDS.email),
    phone: field(FIELDS.phone),
    note: field(FIELDS.note),
    consent: field(FIELDS.consent),
  })
  if (!parsed.success) {
    const errors = [...new Set(parsed.error.issues.map((issue) => issue.message))]
    return failure(400, 'Noe mangler eller er feil i skjemaet:', errors)
  }

  const session = course?.sessions?.find((s) => s._key === parsed.data.group)
  const today = todayInNorway()
  if (!course || course.signupUrl || !session || (session.startDate && session.startDate < today)) {
    return failure(
      409,
      `Kursgruppen du valgte, er ikke lenger åpen for påmelding. Velg en annen gruppe på kurssiden${contact ? `, eller ${contact}` : ''}.`,
    )
  }
  if (!course.recipient) {
    console.error(`[course-signup] No recipient for course ${course._id}: set «Påmeldinger sendes til» or the clinic's email.`)
    return failure(500, `Vi fikk ikke sendt påmeldingen på grunn av en feil hos oss. ${contact ? `Du kan ${contact}.` : ''}`.trim())
  }

  const [toClinic, confirmation] = composeEmails(parsed.data, course, session, settings, course.recipient)
  try {
    await send(toClinic!)
  } catch (error) {
    console.error('[course-signup] Sending to the clinic failed:', error)
    return failure(502, `Vi fikk ikke sendt påmeldingen akkurat nå. ${tryAgain}`)
  }
  // The clinic has the signup now; a missing confirmation shouldn't make the participant sign up twice.
  await send(confirmation!).catch((error) => console.error('[course-signup] Sending the confirmation failed:', error))

  const waitlist = Boolean(session.fullyBooked)
  return {
    ok: true,
    status: 200,
    waitlist,
    title: waitlist ? 'Du står på ventelisten' : 'Takk, du er påmeldt!',
    text: waitlist
      ? `Gruppen er full, men vi tar kontakt hvis det blir ledig plass. Vi har sendt en bekreftelse til ${parsed.data.email}.`
      : `Vi har sendt en bekreftelse til ${parsed.data.email}.`,
    summary: [course.title, groupLabel(session), startLabel(session)].filter(Boolean).join(' · '),
  }
}
