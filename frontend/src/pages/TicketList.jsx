import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { StatusBadge, PriorityBadge } from "../components/Badges";
import { STATUSES, PRIORITIES, label, formatDate } from "../utils/format";

const TicketList = () => {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";

  const [filters, setFilters] = useState({ search: "", status: "", priority: "", sort: "newest" });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ tickets: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setPage(1); // go back to the first page whenever a filter changes
  };

  useEffect(() => {
    let cancelled = false;

    // Wait 400ms after the last keystroke before calling the API
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      // Send only the filters that have a value (the backend rejects empty strings)
      const params = { page, limit: 8 };
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });

      try {
        const { data } = await api.get("/tickets", { params });
        if (!cancelled) setResult(data);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, page]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">{isAdmin ? "All Tickets" : "My Tickets"}</h1>
          <p className="muted">
            {isAdmin ? "Manage tickets from all users" : "Tickets you have submitted"}
          </p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary !text-white no-underline">
          + New Ticket
        </Link>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="toolbar !mb-0">
          <input
            name="search"
            placeholder="Search by title or description"
            value={filters.search}
            onChange={handleChange}
          />
          <select name="status" value={filters.status} onChange={handleChange}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{label(s)}</option>
            ))}
          </select>
          <select name="priority" value={filters.priority} onChange={handleChange}>
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select name="sort" value={filters.sort} onChange={handleChange}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="updated">Recently updated</option>
          </select>
        </div>
      </div>

      <p className="muted mb-2">
        Showing {result.tickets.length} of {result.total} tickets
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <p className="muted">Loading...</p>
        ) : result.tickets.length === 0 ? (
          <p className="muted">No tickets found.</p>
        ) : (
          result.tickets.map((t) => (
            <div key={t._id} className="ticket-row">
              <div className="min-w-0">
                <Link to={`/tickets/${t._id}`} className="font-semibold">{t.title}</Link>
                <p className="muted truncate">
                  {isAdmin && `${t.createdBy?.name} · `}
                  <span className="capitalize">{t.category}</span> · {formatDate(t.createdAt)}
                </p>
              </div>
              <div className="ticket-meta shrink-0">
                <PriorityBadge priority={t.priority} />
                <StatusBadge status={t.status} />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {result.pages > 1 && (
        <div className="pagination">
          <button className="btn btn-light" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span className="muted">
            Page {page} of {result.pages}
          </span>
          <button className="btn btn-light" disabled={page >= result.pages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default TicketList;