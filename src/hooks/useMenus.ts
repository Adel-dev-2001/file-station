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
        setIsMobileMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') {
        return;
      }

      const candidateIds: string[] = [];
      if (isMobileMenuOpen) candidateIds.push('mobile-navigation');
      if (activeDropdown) candidateIds.push(`nav-menu-${activeDropdown}`);
      if (isLangMenuOpen) candidateIds.push('language-menu');

      if (candidateIds.length === 0) {
        return;
      }

      setActiveDropdown(null);
      setIsLangMenuOpen(false);
      setIsMobileMenuOpen(false);

      // Return focus to the visible disclosure trigger (skip hidden triggers after viewport resize).
      const visibleTrigger = candidateIds
        .map((id) =>
          dropdownRef.current?.querySelector<HTMLButtonElement>(
            `button[aria-controls="${id}"]`,
          ),
        )
        .find((el) => el && el.getClientRects().length > 0);
      visibleTrigger?.focus();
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
    setIsLangMenuOpen(false);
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
