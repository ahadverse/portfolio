import React from "react";
import * as FaIcons from "react-icons/fa";
import * as MdIcons from "react-icons/md";
import { IconType } from "react-icons";
import { ContactMethod } from "../types/interface";
import contacts from "../../../data/contacts-list.json";

interface ContactMethodsListProps {}

const IconMap: { [key: string]: IconType } = {
  ...FaIcons,
  ...MdIcons,
};

interface IconRendererProps {
  iconName: string;
  iconClass: string;
}

const IconRenderer: React.FC<IconRendererProps> = ({ iconName, iconClass }) => {
  const IconComponent = IconMap[iconName];

  if (!IconComponent) {
    return (
      <div
        className={`w-8 h-8 flex items-center justify-center rounded-full bg-theme-secondary text-theme-primary`}
      >
        ?
      </div>
    );
  }

  return (
    <div
      className={`w-8 h-8 flex items-center justify-center rounded-full ${iconClass}`}
    >
      <IconComponent size={18} />
    </div>
  );
};

const ContactMethodsList: React.FC<ContactMethodsListProps> = () => {
  const typedContacts = contacts as ContactMethod[];

  const otherContacts = typedContacts;

  const formatSubtitle = (contact: ContactMethod): React.ReactNode => {
    // mailto: and tel: must open in the same tab so the OS handler takes over.
    const isDirectHandler = /^(mailto:|tel:)/.test(contact.link || "");

    return (
      <a
        href={contact.link || "#"}
        {...(isDirectHandler
          ? {}
          : { target: "_blank", rel: "noopener noreferrer" })}
        className='hover:text-primary text-theme-primary hover:underline break-all'
      >
        {contact.subtitle}
      </a>
    );
  };

  return (
    <div
      data-reveal
      className=' mx-auto bg-theme rounded-xl shadow-sm overflow-hidden border border-theme'
    >
      <div className='p-5 flex items-center border-b border-theme'>
        <div className='w-1 h-8 bg-theme-primary mr-4 rounded-full hidden sm:block'></div>
        <h2 className='text-xl font-semibold text-theme-primary'>
          Social Links
        </h2>
      </div>

      <div className='divide-y divide-gray-50 dark:divide-gray-700'>
        {otherContacts.map((contact, index) => (
          <div
            key={index}
            className='flex items-start justify-between p-4 hover:bg-theme-secondary transition duration-150'
          >
            <div className='flex items-start'>
              <IconRenderer
                iconName={contact.icon}
                iconClass={contact.iconClass}
              />
              <div className='ml-4 text-sm'>
                <p className='font-semibold text-theme-primary'>
                  {contact.title}
                </p>
                {formatSubtitle(contact)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ContactMethodsList;
