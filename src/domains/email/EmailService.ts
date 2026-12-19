import { CreateEmailOptions, Resend } from "resend"
import { isValidEmail } from "../../utils/email/isValidEmail"
import { InvalidPayloadError400 } from "../../utils/errors/InvalidPayloadError400"
import { UserTokenRepository } from "../user-token/UserTokenRepository"
import UserRepository from "../user/UserRepository"

// Without a verified domain, Resend only accepts onboarding@resend.dev as the sender
// and only delivers to the email of the Resend account owner.
const DEFAULT_FROM = "Ideameter <onboarding@resend.dev>"

export class EmailService {
  constructor(
    // new Resend() throws when the key is missing, so only create it when there is a key
    private resend: Resend | null = process.env.RESEND_API_KEY
      ? new Resend(process.env.RESEND_API_KEY)
      : null,
    private userRepo = new UserRepository(),
    private tokenRepo = new UserTokenRepository()
  ) {}

  private sendEmail(email: Omit<CreateEmailOptions, "from">) {
    if (!this.resend) {
      console.log("RESEND_API_KEY not set. Email not sent.")
      return
    }

    this.resend.emails
      .send({
        ...email,
        from: process.env.RESEND_FROM_EMAIL || DEFAULT_FROM,
      } as CreateEmailOptions)
      .then(({ error }) => {
        if (error) {
          console.log(error.message)
          return
        }
        console.log("Email sent!")
      })
      .catch((error) => {
        console.log(error.message)
      })
  }

  notifyNewUserToDevs(username: string) {
    const devsEmailsString = process.env.NOTIFY_NEW_USER_TO_DEVS

    if (!devsEmailsString?.trim()) return

    const devsEmails = devsEmailsString.split(";").map((s) => s.trim())

    this.sendEmail({
      to: devsEmails,
      subject: "New user in ideameter - " + username,
      text: "congrats to us :)",
    })
  }

  async sendPasswordResetEmail(email: string) {
    if (!isValidEmail(email)) throw new InvalidPayloadError400("Invalid email.")

    const registeredUser = await this.userRepo.findByEmail(email)
    if (!registeredUser) return true

    await this.tokenRepo.deleteAllPasswordResetTokens(registeredUser.id)

    const token = await this.tokenRepo.createPasswordResetToken(
      registeredUser.id
    )

    const url =
      process.env.CLIENT_BASE_URL +
      "/password-reset?token=" +
      token.token +
      "&userId=" +
      registeredUser.id

    this.sendEmail({
      to: registeredUser.email,
      subject: "Ideameter - Password reset",
      text: "Enter this link to complete your password reset: " + url,
      html: `Enter this link to complete your password reset: <br/>
            <a href="${url}">${url}</a>
        `,
    })

    return true
  }
}
