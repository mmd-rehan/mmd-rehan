/** The gradient pill from the spec. The portrait listens for hovers on every .contact-btn. */
export function ContactButton({ href = '#credits', label = 'Contact Me' }: { href?: string; label?: string }) {
  return (
    <a className="contact-btn" href={href}>
      {label}
    </a>
  )
}
