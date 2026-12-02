import React from "react";
import type { IconType } from "react-icons";
import {
  SiAmazons3,
  SiAmazonwebservices,
  SiAntdesign,
  SiCloudinary,
  SiDigitalocean,
  SiDocker,
  SiExpress,
  SiFirebase,
  SiGit,
  SiGithub,
  SiGithubactions,
  SiJavascript,
  SiJira,
  SiJsonwebtokens,
  SiMongodb,
  SiMongoose,
  SiMui,
  SiMysql,
  SiNextdotjs,
  SiNginx,
  SiNodedotjs,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiReact,
  SiRedis,
  SiRedux,
  SiTailwindcss,
  SiTypeorm,
  SiTypescript,
  SiVercel,
} from "react-icons/si";
import {
  TbApi,
  TbCode,
  TbPhoto,
  TbPlugConnected,
  TbShieldLock,
} from "react-icons/tb";

interface Glyph {
  Icon: IconType;
  /** Brand colour (light theme). Omit to follow the text colour (black/white brands). */
  color?: string;
  /** Lighter variant for the dark theme, when the brand colour is too dim on it. */
  dark?: string;
}

/** Generic (non-brand) icons use the site's primary blue, lightened on dark. */
const ACCENT = { color: "#0A66C2", dark: "#4C9AFF" };

/**
 * Skill name (lower-case) -> icon(s). Brands use their official colour; brands
 * whose mark is black/navy (Next.js, Express, Vercel, Prisma, GitHub, JWT)
 * follow the text colour so they stay visible in either theme. Skills with no
 * brand mark (REST APIs, NextAuth, ImageKit, ...) get a generic icon. Two icons
 * are used for "A / B" and "A & B" skills.
 */
const SKILL_GLYPHS: Record<string, Glyph[]> = {
  javascript: [{ Icon: SiJavascript, color: "#F7DF1E" }],
  typescript: [{ Icon: SiTypescript, color: "#3178C6" }],

  react: [{ Icon: SiReact, color: "#149ECA" }],
  "next.js": [{ Icon: SiNextdotjs }],
  redux: [{ Icon: SiRedux, color: "#764ABC", dark: "#A57DE8" }],
  "tailwind css": [{ Icon: SiTailwindcss, color: "#06B6D4" }],
  "material ui / ant design": [
    { Icon: SiMui, color: "#007FFF" },
    { Icon: SiAntdesign, color: "#0170FE" },
  ],

  "node.js": [{ Icon: SiNodedotjs, color: "#5FA04E" }],
  "express.js": [{ Icon: SiExpress }],
  "rest apis": [{ Icon: TbApi, ...ACCENT }],

  mongodb: [{ Icon: SiMongodb, color: "#47A248" }],
  mongoose: [{ Icon: SiMongoose, color: "#B83232", dark: "#EF5B5B" }],
  "postgresql / mysql": [
    { Icon: SiPostgresql, color: "#4169E1", dark: "#6F90FF" },
    { Icon: SiMysql, color: "#4479A1", dark: "#6FA3CF" },
  ],
  prisma: [{ Icon: SiPrisma }],
  typeorm: [{ Icon: SiTypeorm, color: "#E83524" }],
  redis: [{ Icon: SiRedis, color: "#FF4438" }],

  nextauth: [{ Icon: TbShieldLock, ...ACCENT }],
  "firebase auth": [{ Icon: SiFirebase, color: "#F9A825", dark: "#FFCA28" }],
  "jwt & role-based access": [
    { Icon: SiJsonwebtokens },
    { Icon: TbShieldLock, ...ACCENT },
  ],

  vercel: [{ Icon: SiVercel }],
  aws: [{ Icon: SiAmazonwebservices, color: "#FF9900" }],
  digitalocean: [{ Icon: SiDigitalocean, color: "#0080FF" }],
  "docker & ci/cd": [
    { Icon: SiDocker, color: "#2496ED" },
    { Icon: SiGithubactions, color: "#2088FF" },
  ],
  nginx: [{ Icon: SiNginx, color: "#009639" }],

  cloudinary: [{ Icon: SiCloudinary, color: "#3448C5", dark: "#7A8BFF" }],
  imagekit: [{ Icon: TbPhoto, ...ACCENT }],
  "aws s3": [{ Icon: SiAmazons3, color: "#569A31" }],
  "third-party apis": [{ Icon: TbPlugConnected, ...ACCENT }],

  "git & github": [{ Icon: SiGit, color: "#F05032" }, { Icon: SiGithub }],
  postman: [{ Icon: SiPostman, color: "#FF6C37" }],
  jira: [{ Icon: SiJira, color: "#2684FF" }],
};

const FALLBACK: Glyph[] = [{ Icon: TbCode, ...ACCENT }];

/** Colours are applied through the `.skill-glyph` rule in globals.css (theme-aware). */
const glyphStyle = ({ color, dark }: Glyph) =>
  ({ "--glyph": color, "--glyph-dark": dark }) as React.CSSProperties;

/** Rounded tile holding the icon(s) for a skill. Decorative: the name sits next to it. */
export function SkillIcon({ name }: { name: string }) {
  const glyphs = SKILL_GLYPHS[name.trim().toLowerCase()] ?? FALLBACK;
  const pair = glyphs.length > 1;

  return (
    <span
      aria-hidden='true'
      className='border-theme bg-theme-secondary text-theme-primary relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border'
    >
      {pair
        ? // Two icons sit on opposite corners so each can stay legible.
          glyphs.slice(0, 2).map((glyph, i) => (
            <glyph.Icon
              key={i}
              size={17}
              className={`skill-glyph absolute ${i === 0 ? "top-[3px] left-[3px]" : "right-[3px] bottom-[3px]"}`}
              style={glyphStyle(glyph)}
            />
          ))
        : glyphs.map((glyph, i) => (
            <glyph.Icon
              key={i}
              size={20}
              className='skill-glyph'
              style={glyphStyle(glyph)}
            />
          ))}
    </span>
  );
}

/** One row of a skills list: icon tile + "Name — description". */
export default function SkillItem({
  name,
  desc,
}: {
  name: string;
  desc: string;
}) {
  return (
    <li className='text-theme-primary flex items-start gap-3 text-sm leading-relaxed'>
      <SkillIcon name={name} />
      <p className='min-w-0 pt-1.5'>
        <span className='font-semibold'>{name}</span>
        <span className='text-theme-secondary mx-2'>—</span>
        <span className='text-theme-secondary'>{desc}</span>
      </p>
    </li>
  );
}
