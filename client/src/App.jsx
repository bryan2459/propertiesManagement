import { useEffect, useState } from 'react';

const apiBase = 'http://localhost:4000/api';
const uploadsBase = 'http://localhost:4000';

const getAttachmentUrl = (file) => {
  const rawUrl = typeof file === 'string' ? file : file?.url;
  if (!rawUrl) return '#';
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  return `${uploadsBase}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
};

const fetchJson = async (url, options) => {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || res.statusText);
  }
  return res.json();
};

function App() {
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [years, setYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);
  const [months, setMonths] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [newProperty, setNewProperty] = useState({ Address: '', OwnerName: '' });
  const [newYear, setNewYear] = useState({ CalendarYear: new Date().getFullYear() });
  const [newMonth, setNewMonth] = useState({ MonthNumber: 1 });
  const [newTransaction, setNewTransaction] = useState({ Amount: '', TransactionDate: '', Description: '' });
  const [attachmentFiles, setAttachmentFiles] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadProperties();
  }, []);

  useEffect(() => {
    if (selectedProperty) {
      loadYears(selectedProperty.PropertyID);
    } else {
      setYears([]);
      setSelectedYear(null);
      setMonths([]);
      setSelectedMonth(null);
      setTransactions([]);
    }
  }, [selectedProperty]);

  useEffect(() => {
    if (selectedYear) {
      loadMonths(selectedYear.YearID);
    } else {
      setMonths([]);
      setSelectedMonth(null);
      setTransactions([]);
    }
  }, [selectedYear]);

  useEffect(() => {
    if (selectedMonth) {
      loadTransactions(selectedMonth.MonthID);
    } else {
      setTransactions([]);
    }
  }, [selectedMonth]);

  const loadProperties = async () => {
    try {
      const data = await fetchJson(`${apiBase}/properties`);
      setProperties(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadYears = async (propertyId) => {
    try {
      const data = await fetchJson(`${apiBase}/years?propertyId=${propertyId}`);
      setYears(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadMonths = async (yearId) => {
    try {
      const data = await fetchJson(`${apiBase}/months?yearId=${yearId}`);
      setMonths(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadTransactions = async (monthId) => {
    try {
      const data = await fetchJson(`${apiBase}/transactions?monthId=${monthId}`);
      setTransactions(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddProperty = async () => {
    try {
      const result = await fetchJson(`${apiBase}/properties`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProperty)
      });
      setProperties([result, ...properties]);
      setNewProperty({ Address: '', OwnerName: '' });
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddYear = async () => {
    if (!selectedProperty) return;
    try {
      const result = await fetchJson(`${apiBase}/years`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ PropertyID: selectedProperty.PropertyID, CalendarYear: newYear.CalendarYear })
      });
      setYears([result, ...years]);
      setNewYear({ CalendarYear: new Date().getFullYear() });
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddMonth = async () => {
    if (!selectedYear) return;
    try {
      const result = await fetchJson(`${apiBase}/months`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ YearID: selectedYear.YearID, MonthNumber: newMonth.MonthNumber })
      });
      setMonths([...months, result]);
      setNewMonth({ MonthNumber: 1 });
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddTransaction = async () => {
    if (!selectedMonth) return;
    try {
      const formData = new FormData();
      formData.append('MonthID', selectedMonth.MonthID);
      formData.append('Amount', newTransaction.Amount);
      formData.append('TransactionDate', newTransaction.TransactionDate);
      formData.append('Description', newTransaction.Description);
      attachmentFiles.forEach((file) => formData.append('attachments', file));
      const res = await fetch(`${apiBase}/transactions`, { method: 'POST', body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || res.statusText);
      }
      const result = await res.json();
      setTransactions([result, ...transactions]);
      setNewTransaction({ Amount: '', TransactionDate: '', Description: '' });
      setAttachmentFiles([]);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteProperty = async (id) => {
    await fetchJson(`${apiBase}/properties/${id}`, { method: 'DELETE' });
    setProperties(properties.filter((item) => item.PropertyID !== id));
    if (selectedProperty?.PropertyID === id) setSelectedProperty(null);
  };

  const handleDeleteYear = async (id) => {
    await fetchJson(`${apiBase}/years/${id}`, { method: 'DELETE' });
    setYears(years.filter((item) => item.YearID !== id));
    if (selectedYear?.YearID === id) setSelectedYear(null);
  };

  const handleDeleteMonth = async (id) => {
    await fetchJson(`${apiBase}/months/${id}`, { method: 'DELETE' });
    setMonths(months.filter((item) => item.MonthID !== id));
    if (selectedMonth?.MonthID === id) setSelectedMonth(null);
  };

  const handleDeleteTransaction = async (id) => {
    await fetchJson(`${apiBase}/transactions/${id}`, { method: 'DELETE' });
    setTransactions(transactions.filter((item) => item.TransactionID !== id));
  };

  return (
    <div className="app-shell">
      <header>
        <h1>Property Transactions</h1>
        <p>Record properties, yearly data, monthly periods, and transactions with attachments.</p>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <section className="card grid-2">
        <div>
          <h2>Properties</h2>
          <div className="form-row">
            <input
              value={newProperty.Address}
              onChange={(e) => setNewProperty({ ...newProperty, Address: e.target.value })}
              placeholder="Address"
            />
            <input
              value={newProperty.OwnerName}
              onChange={(e) => setNewProperty({ ...newProperty, OwnerName: e.target.value })}
              placeholder="Owner name"
            />
            <button onClick={handleAddProperty}>Add</button>
          </div>
          <div className="list">
            {properties.map((property) => (
              <div
                key={property.PropertyID}
                className={`list-item ${selectedProperty?.PropertyID === property.PropertyID ? 'active' : ''}`}
                onClick={() => setSelectedProperty(property)}
              >
                <strong>{property.Address}</strong>
                <span>{property.OwnerName}</span>
                <button className="small" onClick={(e) => { e.stopPropagation(); handleDeleteProperty(property.PropertyID); }}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2>Years</h2>
          {selectedProperty ? (
            <>
              <div className="form-row">
                <input
                  type="number"
                  value={newYear.CalendarYear}
                  onChange={(e) => setNewYear({ CalendarYear: Number(e.target.value) })}
                  min="2000"
                  max="2100"
                />
                <button onClick={handleAddYear}>Add Year</button>
              </div>
              <div className="list">
                {years.map((year) => (
                  <div
                    key={year.YearID}
                    className={`list-item ${selectedYear?.YearID === year.YearID ? 'active' : ''}`}
                    onClick={() => setSelectedYear(year)}
                  >
                    <strong>{year.CalendarYear}</strong>
                    <button className="small" onClick={(e) => { e.stopPropagation(); handleDeleteYear(year.YearID); }}>
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div>Select a property to manage years.</div>
          )}
        </div>
      </section>

      <section className="card grid-2">
        <div>
          <h2>Months</h2>
          {selectedYear ? (
            <>
              <div className="form-row">
                <input
                  type="number"
                  value={newMonth.MonthNumber}
                  onChange={(e) => setNewMonth({ MonthNumber: Number(e.target.value) })}
                  min="1"
                  max="12"
                />
                <button onClick={handleAddMonth}>Add Month</button>
              </div>
              <div className="list">
                {months.map((month) => (
                  <div
                    key={month.MonthID}
                    className={`list-item ${selectedMonth?.MonthID === month.MonthID ? 'active' : ''}`}
                    onClick={() => setSelectedMonth(month)}
                  >
                    <strong>Month {month.MonthNumber}</strong>
                    <button className="small" onClick={(e) => { e.stopPropagation(); handleDeleteMonth(month.MonthID); }}>
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div>Select a year to manage months.</div>
          )}
        </div>

        <div>
          <h2>Transactions</h2>
          {selectedMonth ? (
            <>
              <div className="form-row column">
                <input
                  type="number"
                  value={newTransaction.Amount}
                  onChange={(e) => setNewTransaction({ ...newTransaction, Amount: e.target.value })}
                  placeholder="Amount"
                />
                <input
                  type="date"
                  value={newTransaction.TransactionDate}
                  onChange={(e) => setNewTransaction({ ...newTransaction, TransactionDate: e.target.value })}
                />
                <input
                  value={newTransaction.Description}
                  onChange={(e) => setNewTransaction({ ...newTransaction, Description: e.target.value })}
                  placeholder="Description"
                />
                <input
                  type="file"
                  multiple
                  onChange={(e) => setAttachmentFiles(Array.from(e.target.files))}
                />
                <button onClick={handleAddTransaction}>Add Transaction</button>
              </div>
              <div className="list">
                {transactions.map((transaction) => (
                  <div key={transaction.TransactionID} className="list-item">
                    <strong>{transaction.Description || 'No description'}</strong>
                    <span>{transaction.TransactionDate}</span>
                    <span>${transaction.Amount}</span>
                    <div className="attachments">
                      {transaction.Attachments?.map((file, index) => (
                        <a key={index} href={getAttachmentUrl(file)} target="_blank" rel="noreferrer">
                          {file.originalName}
                        </a>
                      ))}
                    </div>
                    <button className="small" onClick={() => handleDeleteTransaction(transaction.TransactionID)}>
                      Delete
                    </button>
                  </div>
                ))}
                {transactions.length === 0 && <div>No transactions yet.</div>}
              </div>
            </>
          ) : (
            <div>Select a month to view transactions.</div>
          )}
        </div>
      </section>
    </div>
  );
}

export default App;
