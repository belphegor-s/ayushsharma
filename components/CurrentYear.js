'use client';

import { useEffect, useState } from 'react';

// Static pages bake in the year they were built. `initial` comes from the server so hydration
// matches the HTML, then the visitor's own clock corrects it.
export default function CurrentYear({ initial }) {
  const [year, setYear] = useState(initial);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return year;
}
