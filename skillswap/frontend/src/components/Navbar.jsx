import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Navbar() {
  var auth = useAuth();
  var navigate = useNavigate();
  var [notifications, setNotifications] = useState([]);
  var [showNotif, setShowNotif] = useState(false);
  var dropdownRef = useRef(null);

  useEffect(function() {
    if (!auth.user) return;
    function fetchNotifs() {
      api.get('/notifications')
        .then(function(res) { setNotifications(res.data); })
        .catch(function() {});
    }
    fetchNotifs();
    var interval = setInterval(fetchNotifs, 30000); // poll every 30s
    return function() { clearInterval(interval); };
  }, [auth.user]);

  // Close dropdown when clicking outside
  useEffect(function() {
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotif(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return function() { document.removeEventListener('mousedown', handleClick); };
  }, []);

  function handleLogout() {
    auth.logout();
    navigate('/');
  }

  function handleOpenNotif() {
    setShowNotif(!showNotif);
    // Mark all as read when opened
    var unread = notifications.filter(function(n) { return !n.read; });
    if (unread.length > 0) {
      api.put('/notifications/read-all').catch(function() {});
      setNotifications(function(prev) {
        return prev.map(function(n) { return Object.assign({}, n, { read: true }); });
      });
    }
  }

  var unreadCount = notifications.filter(function(n) { return !n.read; }).length;

  function notifIcon(type) {
    if (type === 'reschedule') return '📅';
    if (type === 'completed') return '✅';
    if (type === 'update') return '✏️';
    if (type === 'resource') return '📄';
    if (type === 'assignment') return '📝';
    if (type === 'approval') return '🎉';
    return '🔔';
  }

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold text-indigo-600">SkillSwap</Link>
        <div className="flex items-center gap-4">
          <Link to="/sessions" className="text-gray-600 hover:text-indigo-600 transition">Browse</Link>
          {auth.user ? (
            <React.Fragment>
              <Link to="/create-session" className="text-gray-600 hover:text-indigo-600 transition">Host Session</Link>
              <Link to="/dashboard" className="text-gray-600 hover:text-indigo-600 transition">Dashboard</Link>

              {/* Notification Bell */}
              <div className="relative" ref={dropdownRef}>
                <button onClick={handleOpenNotif} className="relative text-gray-600 hover:text-indigo-600 transition p-1">
                  <span className="text-xl">🔔</span>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {showNotif && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-100 z-50">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="font-semibold text-gray-800 text-sm">Notifications</p>
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="text-gray-400 text-sm text-center py-6">No notifications yet</p>
                      ) : (
                        notifications.map(function(n) {
                          return (
                            <div key={n._id} className={'px-4 py-3 border-b border-gray-50 ' + (n.read ? '' : 'bg-indigo-50')}>
                              <p className="text-sm text-gray-700">{notifIcon(n.type)} {n.message}</p>
                              <p className="text-xs text-gray-400 mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button onClick={handleLogout}
                className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-700 transition text-sm">
                Logout
              </button>
            </React.Fragment>
          ) : (
            <React.Fragment>
              <Link to="/login" className="text-gray-600 hover:text-indigo-600 transition">Login</Link>
              <Link to="/register" className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-700 transition text-sm">
                Sign Up
              </Link>
            </React.Fragment>
          )}
        </div>
      </div>
    </nav>
  );
}
