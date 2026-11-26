import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { StatusBadge, PriorityBadge } from "../components/Badges";
import { PRIORITIES, CATEGORIES, formatDate } from "../utils/format";

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard")
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <p className="center-text">Loading...</p>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="muted">
            {user.role === "admin" ? "Overview of all support tickets" : "Track your support tickets"}
          </p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary !text-white no-underline">
          + New Ticket
        </Link>
      </div>

      {/* Stat cards */}
      <div className="stats-grid">
        <div className="stat-box stat-total">
          <p>Total</p>
          <h3>{data.total}</h3>
        </div>
        <div className="stat-box stat-pending">
          <p>Open</p>
          <h3>{data.byStatus.open}</h3>
        </div>
        <div className="stat-box stat-progress">
          <p>In Progress</p>
          <h3>{data.byStatus.in_progress}</h3>
        </div>
        <div className="stat-box stat-done">
          <p>Resolved</p>
          <h3>{data.byStatus.resolved}</h3>
        </div>
      </div>

      {user.role === "admin" && (
        <p className="muted mb-4">
          Registered users: <strong>{data.totalUsers}</strong> · Closed tickets:{" "}
          <strong>{data.byStatus.closed}</strong>
        </p>
      )}

      {/* Priority and category breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-bold">By priority</h2>
          {PRIORITIES.map((p) => (
            <div key={p} className="flex items-center justify-between py-1.5">
              <PriorityBadge priority={p} />
              <span className="font-semibold">{data.byPriority[p]}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <h2 className="mb-3 font-bold">By category</h2>
          {CATEGORIES.map((c) => (
            <div key={c} className="flex items-center justify-between py-1.5">
              <span className="text-sm capitalize">{c}</span>
              <span className="font-semibold">{data.byCategory[c]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent tickets */}
      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-bold">Recent tickets</h2>
          <Link to="/tickets" className="text-sm">View all</Link>
        </div>

        {data.recentTickets.length === 0 ? (
          <p className="muted">No tickets yet.</p>
        ) : (
          data.recentTickets.map((t) => (
            <div key={t._id} className="ticket-row">
              <div>
                <Link to={`/tickets/${t._id}`} className="font-semibold">{t.title}</Link>
                <p className="muted">
                  {user.role === "admin" && `${t.createdBy?.name} · `}
                  {formatDate(t.createdAt)}
                </p>
              </div>
              <div className="ticket-meta">
                <PriorityBadge priority={t.priority} />
                <StatusBadge status={t.status} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Dashboard;