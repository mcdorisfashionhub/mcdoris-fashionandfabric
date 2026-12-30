"use client";

import { useState } from "react";

export function useSelection<T extends string | number>() {
  const [selected, setSelected] = useState<T[]>([]);

  const isSelected = (id: T) => selected.includes(id);

  const toggle = (id: T) =>
    setSelected((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    );

  return { selected, isSelected, toggle, setSelected, clear: () => setSelected([]) };
}