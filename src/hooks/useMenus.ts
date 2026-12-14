import { useEffect, useRef, useState } from 'react';

import { useLocation } from 'react-router-dom';

import type { NavCategoryId } from '@/routes';

export function useMenus() {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<NavCategoryId | null>(
    null,
  );
  const dropdownRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setActiveDropdown(null);
        setIsLangMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') {
        return;
      }

      const openControlId = activeDropdown
        ? `nav-menu-${activeDropdown}`
        : isLangMenuOpen
          ? 'language-menu'
          : isMobileMenuOpen
            ? 'mobile-navigation'
            : null;

      if (!openControlId) {
        return;
      }

      setActiveDropdown(null);
      setIsLangMenuOpen(false);
      setIsMobileMenuOpen(false);

      // Return focus to the disclosure trigger when closing via Escape.
      const trigger = dropdownRef.current?.querySelector<HTMLButtonElement>(
        `button[aria-controls="${openControlId}"]`,
      );
      trigger?.focus();
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeDropdown, isLangMenuOpen, isMobileMenuOpen]);

  useEffect(() => {
    setActiveDropdown(null);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const closeMenus = () => {
    setActiveDropdown(null);
    setIsLangMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  return {
    pathname: location.pathname,
    dropdownRef,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    isLangMenuOpen,
    setIsLangMenuOpen,
    activeDropdown,
    setActiveDropdown,
    closeMenus,
  };
}
