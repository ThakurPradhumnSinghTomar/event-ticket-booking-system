import EventExplorer from "../components/events/event-explorer";

export default function AdminPage() {
  return (
    <section>
      <h1 className="mb-6 text-3xl font-semibold">Event Management</h1>
      <EventExplorer isAdmin />
    </section>
  );
}
