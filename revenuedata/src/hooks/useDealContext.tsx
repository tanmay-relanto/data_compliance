"use client";
import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface DealContextType {
  selectedDealId: string;
  setSelectedDealId: (id: string) => void;
}

const DealContext = createContext<DealContextType | undefined>(undefined);

export function DealProvider({ children }: { children: ReactNode }) {
  const [selectedDealId, setSelectedDealIdState] = useState<string>("");

  useEffect(() => {
    const saved = localStorage.getItem("selectedDealId");
    if (saved) {
      setSelectedDealIdState(saved);
    }
  }, []);

  const setSelectedDealId = (id: string) => {
    setSelectedDealIdState(id);
    if (id) {
      localStorage.setItem("selectedDealId", id);
    } else {
      localStorage.removeItem("selectedDealId");
    }
  };

  return (
    <DealContext.Provider value={{ selectedDealId, setSelectedDealId }}>
      {children}
    </DealContext.Provider>
  );
}

export function useDealContext() {
  const context = useContext(DealContext);
  if (!context) {
    throw new Error("useDealContext must be used within a DealProvider");
  }
  return context;
}
