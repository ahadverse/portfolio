"use client";

import ContactModal from "@/components/modals/ContactModal";
import Link from "next/link";
import React, { useState } from "react";
import { BiDownArrowAlt, BiLoaderAlt } from "react-icons/bi";
import { IoIosSend } from "react-icons/io";
import BannerGlobes from "./BannerGlobes";

// --- Profile Data Interface ---
interface ProfileData {
  name: string;
  headline: string;
  foundation: string;
  foundationName: string;
  badge: string;
  education: string;
  foundationUrl: string;
  currentEducation: string;
  currentEducationImageUrl: string;
  currentEductionUrl: string;
  currentJobUrl: string;
  currentJob: string;
  avatarUrl: string;
  currentJobImageUrl: string;
  bannerImageUrl: string;
}

interface BannerProps {
  data: ProfileData;
}

/**
 * Small logo for a company / school. Shows the image when there is one;
 * otherwise a clear badge with the initials ("Sirajganj Polytechnic
 * Institute" -> "SP") on the primary colour, instead of a faint letter.
 */
const LogoBadge = ({ src, name }: { src?: string; name?: string }) => {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className='h-6 w-6 shrink-0 object-contain' src={src} alt={name} />;
  }
  const initials = (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <div
      aria-hidden='true'
      className='bg-theme-primary flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold tracking-tight text-white'
    >
      {initials}
    </div>
  );
};

const Banner: React.FC<BannerProps> = ({ data }) => {
  const [isDownloading, setIsDownloading] = useState(false);

  // --- Download Logic ---
  const handleDownload = async () => {
    setIsDownloading(true);

    // Simulated delay for visual feedback
    await new Promise((resolve) => setTimeout(resolve, 1200));

    try {
      // Assumes your PDF is at /public/resume.pdf
      const pdfUrl = "/resume.pdf";
      const link = document.createElement("a");
      link.href = pdfUrl;
      link.setAttribute(
        "download",
        `${data.name.replace(/\s+/g, "_")}_Resume.pdf`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Download failed", error);
    } finally {
      setIsDownloading(false);
    }
  };

  const dynamicBg = {
    backgroundImage: `url(${data.bannerImageUrl})`,
  };

  return (
    <div
      id='home'
      data-reveal
      className='bg-theme scroll-mt-20 border border-theme rounded-lg shadow-sm'
    >
      {/* --- Banner Background Section --- */}
      <div
        className={`
          h-32 md:h-40 lg:h-48 rounded-t-lg relative overflow-hidden
          bg-no-repeat bg-center bg-black
          /* Mobile: contain | Desktop (md+): cover */
          bg-cover
        `}
        style={dynamicBg}
      >
        <BannerGlobes />
        {/* <div className='absolute top-2 right-2 p-1 bg-black/50 rounded-full cursor-pointer'></div> */}
      </div>

      {/* --- Profile Info Section --- */}
      <div className='px-4 pb-4 sm:px-6'>
        <div className='relative flex items-end'>
          <img
            className='w-24 h-24 bg-theme sm:w-32 sm:h-32 rounded-full border-4 border-theme -mt-12 sm:-mt-16 object-cover'
            src={data.avatarUrl}
            alt={data.name}
          />
        </div>

        {/* Name and Professional Links */}
        <div className='mt-2 flex flex-col sm:flex-row justify-between items-start'>
          <div>
            <h1 className='text-xl sm:text-2xl font-semibold text-theme-primary'>
              {data.name}
            </h1>

            <p className='text-sm sm:text-base text-theme-secondary mt-1 font-medium'>
              {data.headline}
            </p>

            {/* Foundation Link Logic */}
            {data.foundation && data.foundationName && (
              <div className='text-xs sm:text-sm text-theme-secondary mt-1'>
                {data.foundation}
                {data.foundationUrl ? (
                  <a
                    href={data.foundationUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='text-theme-primary font-medium ml-1 hover:underline'
                  >
                    {data.foundationName}
                  </a>
                ) : (
                  <span className='text-theme-primary font-bold ml-1'>
                    {data.foundationName}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Side Links (Current Job & Education) */}
          <div className='hidden sm:block'>
            {/* Current Job */}
            <div className='flex items-center gap-1 text-sm text-theme-secondary pt-1'>
              <LogoBadge src={data?.currentJobImageUrl} name={data?.currentJob} />

              {data.currentJobUrl ? (
                <Link
                  className='hover:underline hover:text-primary text-theme-primary font-medium'
                  href={data.currentJobUrl}
                  target='_blank'
                >
                  {data?.currentJob}
                </Link>
              ) : (
                <span className='text-theme-primary font-medium'>
                  {data?.currentJob}
                </span>
              )}
            </div>

            {/* Current Education */}
            {data.currentEducation && (
              <div className='flex items-center gap-1 mt-2 text-sm text-theme-secondary'>
                <LogoBadge src={data?.currentEducationImageUrl} name={data?.currentEducation} />
                {data.currentEductionUrl ? (
                  <Link
                    className='hover:underline hover:text-primary text-theme-primary font-medium'
                    href={data.currentEductionUrl}
                    target='_blank'
                  >
                    {data?.currentEducation}
                  </Link>
                ) : (
                  <span className='text-theme-primary font-medium'>
                    {data?.currentEducation}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile View Education */}
        <div className='text-xs text-theme-secondary mt-2 sm:hidden'>
          <div className='flex items-center gap-1 text-sm text-theme-secondary pt-1'>
            <LogoBadge src={data?.currentJobImageUrl} name={data?.currentJob} />

            {data.currentJobUrl ? (
              <Link
                className='hover:underline text-primary font-medium'
                href={data.currentJobUrl}
                target='_blank'
              >
                {data?.currentJob}
              </Link>
            ) : (
              <span className='text-theme-primary font-medium'>{data?.currentJob}</span>
            )}
          </div>

          {/* Current Education */}
          {data.currentEducation && (
            <div className='flex items-center gap-1 mt-2 text-sm text-theme-secondary'>
              <LogoBadge src={data?.currentEducationImageUrl} name={data?.currentEducation} />
              {data.currentEductionUrl ? (
                <Link
                  className='hover:underline text-primary font-medium'
                  href={data.currentEductionUrl}
                  target='_blank'
                >
                  {data?.currentEducation}
                </Link>
              ) : (
                <span className='text-theme-primary font-medium'>
                  {data?.currentEducation}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className='flex gap-2'>
          <ContactModal />

          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className={`mt-5 font-semibold text-sm flex items-center gap-2 px-4 py-1.5 rounded-full border transition-all duration-300 ${
              isDownloading
                ? "bg-theme-secondary text-theme-secondary border-theme cursor-wait"
                : "border-theme-primary text-theme-primary dark:text-white hover:bg-theme-primary hover:text-white cursor-pointer"
            }`}
          >
            {isDownloading ? (
              <>
                <BiLoaderAlt className='text-xl animate-spin' />
                <span>Downloading...</span>
              </>
            ) : (
              <>
                <BiDownArrowAlt className='text-xl' />
                <span>Download CV</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Banner;
