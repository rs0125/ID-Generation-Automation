import React, { useState, useEffect } from 'react';
import DataTable from './components/DataTable';
import Login from './components/Login';
import './index.css';

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRows, setTotalRows] = useState(0);
  const rowsPerPage = 20;

  useEffect(() => {
    console.log('🔍 React: Component mounted');
    console.log('🔍 React: window.api exists?', !!window.api);
    console.log('🔍 React: window.api:', window.api);

    // Check authentication status
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const result = await window.api.checkAuthStatus();
      setAuthenticated(result.authenticated);

      if (result.authenticated) {
        fetchData(1); // Fetch first page if already authenticated
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error('Failed to check auth status:', error);
      setAuthenticated(false);
      setLoading(false);
    } finally {
      setCheckingAuth(false);
    }
  };

  const handleLoginSuccess = () => {
    setAuthenticated(true);
    fetchData(1); // Fetch first page on mount
  };

  const fetchData = async (page = currentPage) => {
    try {
      setLoading(true);
      setError(null);

      const result = await window.api.fetchSheetData(page, rowsPerPage);

      if (result.success) {
        setData(result.data);
        setTotalPages(result.totalPages);
        setTotalRows(result.total);
        setCurrentPage(result.page);
      } else {
        setError(result.error + (result.hint ? `\n\n💡 ${result.hint}` : ''));
      }
    } catch (err) {
      setError('Failed to connect to main process: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Show login screen if not authenticated
  if (checkingAuth) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
          <p style={{ color: '#94a3b8' }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div>
      {/* Header */}
      <header>
        <div className="container">
          <div className="header-content">
            <div>
              <h1>NGO ID Maker</h1>
              <p>Data Dashboard powered by Google Sheets</p>
              {!loading && !error && data.length > 0 && (
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Showing {((currentPage - 1) * rowsPerPage) + 1}-{Math.min((currentPage - 1) * rowsPerPage + data.length, totalRows)} of {totalRows} rows
                </p>
              )}
            </div>
            <button
              onClick={() => fetchData(1)}
              disabled={loading}
              className="btn btn-primary"
            >
              <svg
                style={{ width: '1.25rem', height: '1.25rem' }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              {loading ? 'Loading...' : 'Refresh Data'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container">
        {loading && (
          <div className="loading-container">
            <div className="spinner"></div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.125rem' }}>
              Fetching data from Google Sheets...
            </p>
          </div>
        )}

        {error && (
          <div className="error-box">
            <div className="error-box-content">
              <svg className="error-icon" style={{ width: '1.5rem', height: '1.5rem', color: '#ef4444' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h3>Error Loading Data</h3>
                <p>{error}</p>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && data.length > 0 && (
          <div className="table-container">
            <DataTable
              data={data}
            />

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{
                borderTop: '1px solid var(--border)',
                padding: '1rem 1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'rgba(15, 23, 42, 0.5)'
              }}>
                <button
                  onClick={() => fetchData(currentPage - 1)}
                  disabled={currentPage === 1 || loading}
                  className="btn btn-primary"
                  style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                >
                  ← Previous
                </button>

                <span style={{ color: 'var(--text-secondary)' }}>
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  onClick={() => fetchData(currentPage + 1)}
                  disabled={currentPage >= totalPages || loading}
                  className="btn btn-primary"
                  style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}

        {!loading && !error && data.length === 0 && (
          <div className="empty-state">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>No data found in the sheet</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
