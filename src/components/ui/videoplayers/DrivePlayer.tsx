type GDrivePlayerProps = {
  link: string;
  variant?: "video" | "pdf";
};

const GDrivePlayer = ({ link, variant = "video" }: GDrivePlayerProps) => {
  return (
    <div className={variant === "pdf" ? "w-full h-[75vh]" : "w-full aspect-video"}>
      <iframe
        src={`https://drive.google.com/file/d/${link}/preview`}
        width='100%'
        height='100%'
        allow='autoplay'
      ></iframe>
    </div>
  );
};

export default GDrivePlayer;
