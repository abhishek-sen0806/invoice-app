function pad(n) {
  return String(n).padStart(2, '0');
}

export function toYMD(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

export function formatDisplayDate(iso) {
  if (!iso) return '';
  const x = new Date(iso);
  return x.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
}

/** @param {'Today'|'Week'|'Month'|'Year'|'Custom'} mode */

export function getDateRange(mode, customFrom, customTo) {
  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (mode === 'Today') {
    const s = startOfDay(now);
    return { from: toYMD(s), to: toYMD(s), label: 'Today' };
  }

  if (mode === 'Week') {
    const s = startOfDay(now);
    const day = s.getDay();
    const diff = s.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(s.setDate(diff));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return { from: toYMD(monday), to: toYMD(sunday), label: 'Week' };
  }

  if (mode === 'Month') {
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    const to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { from: toYMD(from), to: toYMD(to), label: 'Month' };
  }

  if (mode === 'Year') {
    const from = new Date(now.getFullYear(), 0, 1);
    const to = new Date(now.getFullYear(), 11, 31);
    return { from: toYMD(from), to: toYMD(to), label: 'Year' };
  }

  // ✅ Custom (IMPORTANT FIX)
  const from = customFrom ? new Date(customFrom) : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = customTo ? new Date(customTo) : now;

  return {
    from: toYMD(startOfDay(from)),
    to: toYMD(startOfDay(to)),
    label: 'Custom',
  };
}