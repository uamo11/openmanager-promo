import React, { createContext, useContext } from "react";

export type Layout = { width: number; height: number; isPortrait: boolean };

const LayoutContext = createContext<Layout>({ width: 1920, height: 1080, isPortrait: false });

export const LayoutProvider: React.FC<{ width: number; height: number; children: React.ReactNode }> = ({
  width,
  height,
  children,
}) => (
  <LayoutContext.Provider value={{ width, height, isPortrait: height > width }}>{children}</LayoutContext.Provider>
);

export const useLayout = (): Layout => useContext(LayoutContext);
