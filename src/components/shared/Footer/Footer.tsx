import type { IconType } from "react-icons";
import { FaGithub, FaLinkedinIn } from "react-icons/fa";
import { MdMailOutline } from "react-icons/md";
import contacts from "../../../data/contacts-list.json";

/** Which contacts show up in the footer, and the icon each one uses. */
const FOOTER_LINKS: { type: string; Icon: IconType }[] = [
  { type: "github", Icon: FaGithub },
  { type: "linkedin", Icon: FaLinkedinIn },
  { type: "email", Icon: MdMailOutline },
];

const Footer = () => {
  const links = FOOTER_LINKS.flatMap(({ type, Icon }) => {
    const contact = contacts.find((c) => c.type === type);
    return contact ? [{ ...contact, Icon }] : [];
  });

  return (
    <footer className='bg-theme border-t border-theme mt-10'>
      <div className='max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 flex flex-col items-center gap-3 text-center'>
        <ul className='flex items-center gap-2'>
          {links.map(({ type, title, link, Icon }) => (
            <li key={type}>
              <a
                href={link}
                aria-label={title}
                title={title}
                // mailto: has to open in the same tab so the mail app takes over.
                {...(link.startsWith("mailto:")
                  ? {}
                  : { target: "_blank", rel: "noopener noreferrer" })}
                className='text-theme-secondary hover:text-primary hover:bg-theme-secondary grid h-9 w-9 place-items-center rounded-full transition-colors duration-200'
              >
                <Icon size={18} />
              </a>
            </li>
          ))}
        </ul>
        <p className='text-theme-secondary text-sm'>
          © {new Date().getFullYear()} Ahad Hossain
        </p>
      </div>
    </footer>
  );
};

export default Footer;
