import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { StatusBadge, PriorityBadge } from "../components/Badges";
import { STATUSES, PRIORITIES, label, formatDate } from "../utils/format";

const TicketDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user.role === "admin";

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [commentText, setCommentText] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const loadTicket = useCallback(async () => {
    const { data } = await api.get(`/tickets/${id}`);
    setTicket(data.ticket);
    setStatus(data.ticket.status);
    setPriority(data.ticket.priority);
  }, [id]);

  const loadComments = useCallback(async () => {
    const { data } = await api.get(`/tickets/${id}/comments`);
    setComments(data.comments);
  }, [id]);

  const loadActivity = useCallback(async () => {
    const { data } = await api.get(`/activity/ticket/${id}`);
    setActivity(data.logs);
  }, [id]);

  useEffect(() => {
    Promise.all([loadTicket(), loadComments(), loadActivity()]).catch((err) =>
      setError(getErrorMessage(err))
    );
  }, [loadTicket, loadComments, loadActivity]);

  // Events are handled in the background on the server, so give the
  // activity log a moment to be written before we reload it
  const refreshActivitySoon = () => setTimeout(() => loadActivity().catch(() => {}), 600);

  // ---------- Admin: update status / priority ----------
  const handleUpdate = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.put(`/tickets/${id}`, { status, priority });
      await loadTicket(); // reload so the owner's name stays populated
      setNotice("Ticket updated");
      refreshActivitySoon();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // ---------- Owner / admin: delete ----------
  const handleDelete = async () => {
    if (!window.confirm("Delete this ticket? This cannot be undone.")) return;
    try {
      await api.delete(`/tickets/${id}`);
      navigate("/tickets");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // ---------- Add a comment ----------
  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(`/tickets/${id}/comments`, { message: commentText });
      setComments([...comments, data.comment]);
      setCommentText("");
      refreshActivitySoon();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!ticket) {
    return error ? <div className="alert alert-error">{error}</div> : <p className="center-text">Loading...</p>;
  }

  const isOwner = ticket.createdBy?._id === user.id;
  const canEditOrDelete = (isOwner && ticket.status === "open") || isAdmin;
  const hasChanges = status !== ticket.status || priority !== ticket.priority;

  return (
    <div>
      <Link to="/tickets" className="muted">&larr; Back to tickets</Link>

      {error && <div className="alert alert-error mt-3">{error}</div>}
      {notice && <div className="alert alert-success mt-3">{notice}</div>}

      <div className="mt-3 grid gap-4 lg:grid-cols-3">
        {/* ---------- Left: ticket + comments ---------- */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-xl font-bold">{ticket.title}</h1>
              <div className="ticket-meta">
                <PriorityBadge priority={ticket.priority} />
                <StatusBadge status={ticket.status} />
              </div>
            </div>

            <p className="muted mt-1">
              By {ticket.createdBy?.name} · <span className="capitalize">{ticket.category}</span> ·{" "}
              {formatDate(ticket.createdAt)}
            </p>

            <p className="mt-4 whitespace-pre-wrap">{ticket.description}</p>

            {ticket.resolvedAt && (
              <p className="muted mt-4">Resolved on {formatDate(ticket.resolvedAt)}</p>
            )}

            {canEditOrDelete && (
              <div className="mt-5 flex gap-4 border-t border-line pt-4">
                {isOwner && !isAdmin && ticket.status === "open" && (
                  <Link to={`/tickets/${id}/edit`} className="link-edit no-underline">Edit</Link>
                )}
                <button className="link-delete" onClick={handleDelete}>Delete</button>
              </div>
            )}
          </div>

          {/* Comments */}
          <div className="card">
            <h2 className="mb-3 font-bold">Comments ({comments.length})</h2>

            {comments.length === 0 && <p className="muted">No comments yet.</p>}

            {comments.map((c) => (
              <div key={c._id} className={`comment ${c.author?.role === "admin" ? "comment-admin" : ""}`}>
                <div className="comment-head">
                  <span className="font-semibold">
                    {c.author?.name}{" "}
                    <span className={`badge role-${c.author?.role}`}>{c.author?.role}</span>
                  </span>
                  <span className="muted">{formatDate(c.createdAt)}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm">{c.message}</p>
              </div>
            ))}

            {ticket.status === "closed" ? (
              <p className="muted mt-3">This ticket is closed. Comments are disabled.</p>
            ) : (
              <form onSubmit={handleComment} className="mt-4">
                <textarea
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  maxLength={1000}
                />
                <button className="btn btn-primary mt-3" disabled={busy || !commentText.trim()}>
                  Add comment
                </button>
              </form>
            )}
          </div>
        </div>

        {/* ---------- Right: admin controls + activity ---------- */}
        <div>
          {isAdmin && (
            <div className="card">
              <h2 className="mb-1 font-bold">Admin controls</h2>

              <label>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{label(s)}</option>
                ))}
              </select>

              <label>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              <button className="btn btn-primary btn-block" onClick={handleUpdate} disabled={busy || !hasChanges}>
                Save changes
              </button>
            </div>
          )}

          <div className="card">
            <h2 className="mb-3 font-bold">Activity</h2>
            {activity.length === 0 && <p className="muted">No activity yet.</p>}

            <ul className="space-y-3">
              {activity.map((log) => (
                <li key={log._id} className="border-l-2 border-brand pl-3">
                  <p className="text-sm">{log.details}</p>
                  <p className="muted !text-xs">
                    {log.actor?.name} · {formatDate(log.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketDetail;