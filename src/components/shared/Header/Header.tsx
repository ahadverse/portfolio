import Link from "next/link";
import ThemeToggle from "../Theme/ThemeToggle";
import SignatureName from "./SignatureName";
import HeaderNav from "./HeaderNav";
import HeaderFrost from "./HeaderFrost";

const Header = () => {
  return (
    <header className='site-header bg-theme border-b border-theme sticky top-0 py-1 z-99 shadow-sm'>
      <nav className='max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-1 flex justify-between items-center'>
        <div className='flex items-center space-x-2'>
          <Link
            href={"/#home"}
            className='text-theme-primary block'
          >
            <SignatureName label='Ahad Hossain' />
          </Link>
        </div>
        <div className='flex items-center space-x-2 sm:space-x-4'>
          <HeaderNav />
          <ThemeToggle />
        </div>
      </nav>
      <HeaderFrost />
    </header>
  );
};
export default Header;
