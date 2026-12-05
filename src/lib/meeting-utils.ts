export type AttendanceCountRow = {
  meeting_id: string;
  attendee_type: string;
  status: string;
};

export function toDateTimeLocal(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function countPresentAttendees(rows: AttendanceCountRow[], meetingId: string) {
  return rows.reduce(
    (counts, row) => {
      if (row.meeting_id !== meetingId || row.status !== 'present') return counts;
      if (row.attendee_type === 'member') counts.presentMembers += 1;
      if (row.attendee_type === 'guest') counts.presentGuests += 1;
      return counts;
    },
    { presentMembers: 0, presentGuests: 0 },
  );
}
