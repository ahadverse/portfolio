"use client";

import * as React from "react";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import { IconButton } from "@mui/material";
import { RxCross2 } from "react-icons/rx";
import YoutubePlayer from "../ui/videoplayers/YoutubePlayer";
import GDrivePlayer from "../ui/videoplayers/DrivePlayer";
import { FaRegEye } from "react-icons/fa";
import AnimatedModal from "./AnimatedModal";

const style = {
  bgcolor: "var(--background)",
  boxShadow: 24,
  p: 5,
  borderRadius: 2,
  width: { xs: "95%", sm: "80%" },
  outline: "none",
  border: "1px solid var(--border)",
};

type SkillsModalProps = {
  source: string;
  videoLink: string;
};

export default function VideoModal({ source, videoLink }: SkillsModalProps) {
  const [open, setOpen] = React.useState(false);
  const handleClose = () => setOpen(false);
  const isPdf = source === "pdf";

  return (
    <div>
      <button
        onClick={() => setOpen(true)}
        className='flex items-center gap-1 border border-theme px-3 rounded-full hover:bg-theme-primary hover:text-white hover:border-theme-primary transition-colors duration-200 text-xs py-1 cursor-pointer text-theme-primary'
      >
        <FaRegEye />
        <p className=' pt-0.3'>{isPdf ? "View PDF" : "View Demo"}</p>
      </button>
      <AnimatedModal open={open} onClose={() => setOpen(false)} sx={style}>
        <IconButton
          onClick={handleClose}
          size='small'
          sx={{
            position: "absolute",
            top: 8,
            right: 8,
          }}
        >
          <RxCross2 />
        </IconButton>
        {source === "youtube" ? (
          <YoutubePlayer url={videoLink} />
        ) : (
          <GDrivePlayer link={videoLink} variant={isPdf ? "pdf" : "video"} />
        )}
      </AnimatedModal>
    </div>
  );
}
