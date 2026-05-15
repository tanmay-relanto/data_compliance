export default function MockBadge({ isMock }: { isMock?: boolean }) {
  if (!isMock) return null;
  return (
    <span className="badge badge-gray" style={{ opacity: 0.7, marginLeft: 8, fontSize: 10 }}>
      Mock
    </span>
  );
}
