
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

import Navbar from "./Navbar";
import CreatePostModal from "../components/post/CreatePostModal";
import MobileBottomNav from "./MobileBottomNav";

const MainLayout = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showNavbar, setShowNavbar] = useState(true);

  const { pathname } = useLocation();

  const isMessagesPage = pathname.startsWith("/messages");

  const lastScrollY = useRef(0);
  const accumulatedScroll = useRef(0);
  const lastDirection = useRef(null);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });

    setShowNavbar(true);
    lastScrollY.current = 0;
    accumulatedScroll.current = 0;
    lastDirection.current = null;
  }, [pathname]);

  // Scroll-direction navbar behavior on ALL screen sizes
  useEffect(() => {
    if (isMessagesPage) return;

    const handleScroll = () => {
      const currentScrollY = Math.max(0, window.scrollY);
      const difference = currentScrollY - lastScrollY.current;

      lastScrollY.current = currentScrollY;

      // Always show navbar near the top.
      if (currentScrollY <= 40) {
        setShowNavbar(true);
        accumulatedScroll.current = 0;
        lastDirection.current = null;
        return;
      }

      if (difference === 0) return;

      const direction = difference > 0 ? "down" : "up";

      if (direction !== lastDirection.current) {
        accumulatedScroll.current = 0;
        lastDirection.current = direction;
      }

      accumulatedScroll.current += Math.abs(difference);

      // Prevent flickering from small scroll movements.
      if (accumulatedScroll.current >= 10) {
        setShowNavbar(direction === "up");
        accumulatedScroll.current = 0;
      }
    };

    // Initialize from the current scroll position.
    lastScrollY.current = window.scrollY;

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pathname, isMessagesPage]);

  return (
    <div
      className={
        isMessagesPage
          ? "flex h-dvh flex-col overflow-hidden bg-black"
          : "min-h-dvh"
      }
    >
      <Navbar
        onOpenModal={() => setIsOpen(true)}
        isVisible={showNavbar}
      />

      {!isMessagesPage && (
        <MobileBottomNav
          onOpenModal={() => setIsOpen(true)}
        />
      )}

      <main
        className={
          isMessagesPage
            ? "min-h-0 flex-1 overflow-hidden"
            : ""
        }
      >
        {children}
      </main>

      <CreatePostModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </div>
  );
};

export default MainLayout;
