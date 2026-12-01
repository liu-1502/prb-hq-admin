import { createContext, useContext } from "react";

/**
 * The shell's top bar, where a page puts its header. Null outside the shell
 * (sign-in pages), where PageHeader renders in place.
 */
export const HeaderSlot = createContext<HTMLElement | null>(null);

export const useHeaderSlot = () => useContext(HeaderSlot);
