import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  TextField,
  InputAdornment,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Menu,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Divider,
  Grid,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  FileDownloadOutlined as ExportIcon,
  ViewColumnOutlined as ColumnIcon,
  Edit as EditIcon,
  Print as PrintIcon,
  DeleteOutline as DeleteIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { isApiConfigured } from '../../api/config';
import { getToken } from '../../utils/authStorage';
import * as invoiceApi from '../../api/invoice';
import { formatMoney } from '../../utils/formatMoney';
import { getDateRange, toYMD, formatDisplayDate } from '../../utils/dateRange';

const PIE_COLORS = ['#1565c0', '#42a5f5', '#90caf9', '#0d47a1', '#1976d2', '#9e9e9e'];

const mockInvoices = [
  {
    invoiceID: 1,
    invoiceNo: 'INV-2025-001',
    invoiceDate: '2025-01-15',
    customerName: 'Acme Corp',
    itemsCount: 3,
    subTotal: 1250.0,
    taxPercentage: 8.5,
    taxAmount: 106.25,
    invoiceAmount: 1356.25,
    updatedOn: null,
  },
  {
    invoiceID: 2,
    invoiceNo: 'INV-2025-002',
    invoiceDate: '2025-01-15',
    customerName: 'Tech Solutions Ltd',
    itemsCount: 5,
    subTotal: 2100.0,
    taxPercentage: 10,
    taxAmount: 210.0,
    invoiceAmount: 2310.0,
    updatedOn: null,
  },
  {
    invoiceID: 3,
    invoiceNo: 'INV-2025-003',
    invoiceDate: '2025-01-14',
    customerName: 'Global Enterprises',
    itemsCount: 2,
    subTotal: 850.0,
    taxPercentage: 7.25,
    taxAmount: 61.63,
    invoiceAmount: 911.63,
    updatedOn: null,
  },
];

function formatInvoiceNo(row) {
  const y = row.invoiceDate ? new Date(row.invoiceDate).getFullYear() : new Date().getFullYear();
  const n = row.invoiceNo;
  if (typeof n === 'string' && n.startsWith('INV')) return n;
  return `INV-${y}-${String(n).padStart(3, '0')}`;
}

function mapApiInvoice(r) {
  return {
    invoiceID: r.invoiceID,
    invoiceNo: formatInvoiceNo(r),
    rawNo: r.invoiceNo,
    invoiceDate: r.invoiceDate,
    customerName: r.customerName,
    itemsCount: r.itemsCount ?? '—',
    subTotal: Number(r.subTotal) || 0,
    taxPercentage: Number(r.taxPercentage) || 0,
    taxAmount: Number(r.taxAmount) || 0,
    invoiceAmount: Number(r.invoiceAmount) || 0,
    updatedOn: r.updatedOn ?? null,
  };
}

const InvoiceList = () => {
  const navigate = useNavigate();
  const useLiveApi = isApiConfigured() && Boolean(getToken());

  const [filterMode, setFilterMode] = useState('Today');
  const [customFrom, setCustomFrom] = useState(toYMD(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [customTo, setCustomTo] = useState(toYMD(new Date()));

  const [invoices, setInvoices] = useState(mockInvoices);
  const [metrics, setMetrics] = useState({ invoiceCount: 247, totalAmount: 125847.5 });
  const [trend12m, setTrend12m] = useState([]);
  const [topItems, setTopItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [sort, setSort] = useState({ key: 'invoiceDate', dir: 'desc' });
  const [columns, setColumns] = useState({
    invoiceNo: true,
    date: true,
    customer: true,
    items: true,
    subTotal: true,
    taxPct: true,
    taxAmt: true,
    total: true,
    actions: true,
  });

  const range = useMemo(() => getDateRange(filterMode, customFrom, customTo), [filterMode, customFrom, customTo]);

  const loadRangeData = useCallback(async () => {
    if (!useLiveApi) {
      setBanner('');
      return;
    }
    setLoading(true);
    setBanner('');
    try {
      const from = range.from;
      const to = range.to;
      const [listRows, met, top] = await Promise.all([
        invoiceApi.invoiceGetList({ fromDate: from, toDate: to }),
        invoiceApi.invoiceGetMetrics(from, to),
        invoiceApi.invoiceTopItems(from, to, 5),
      ]);
      setInvoices(listRows.map(mapApiInvoice));
      setMetrics(met);
      setTopItems(top);
    } catch {
      setBanner('Some invoice data could not be loaded. Showing sample values where needed.');
      setInvoices(mockInvoices);
      setMetrics({ invoiceCount: 247, totalAmount: 125847.5 });
      setTopItems([]);
    } finally {
      setLoading(false);
    }
  }, [useLiveApi, range.from, range.to]);

  const loadTrendOnly = useCallback(async () => {
    if (!useLiveApi) return;
    try {
      const trend = await invoiceApi.invoiceGetTrend12m(new Date());
      setTrend12m(Array.isArray(trend) ? trend : []);
    } catch {
      setTrend12m([]);
    }
  }, [useLiveApi]);

  useEffect(() => {
    loadRangeData();
  }, [loadRangeData]);

  useEffect(() => {
    loadTrendOnly();
  }, [loadTrendOnly]);

  const trendChartData = useMemo(
    () =>
      trend12m.map((r) => ({
        label: new Date(r.monthStart).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        amountSum: Number(r.amountSum) || 0,
        invoiceCount: r.invoiceCount ?? 0,
      })),
    [trend12m]
  );

  const pieData = useMemo(() => {
    const rows = (topItems || []).filter((x) => Number(x.amountSum) > 0);
    if (!rows.length) return [];
    return rows.map((r) => ({
      name: r.itemName || '—',
      value: Number(r.amountSum) || 0,
    }));
  }, [topItems]);

  const offlineTotals = useMemo(
    () => ({
      count: invoices.length,
      total: invoices.reduce((s, i) => s + (Number(i.invoiceAmount) || 0), 0),
    }),
    [invoices]
  );

  const handleFilterClick = (mode) => {
    setFilterMode(mode);
    setPage(0);
  };

  const filteredInvoices = useMemo(() => {
    let rows = invoices.filter(
      (inv) =>
        String(inv.invoiceNo).toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(inv.customerName || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    rows = [...rows].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (av == null || bv == null) return 0;
      if (av < bv) return sort.dir === 'asc' ? -1 : 1;
      if (av > bv) return sort.dir === 'asc' ? 1 : -1;
      return 0;
    });
    return rows;
  }, [invoices, searchTerm, sort]);

  const toggleSort = (key) => {
    setSort((s) => ({
      key,
      dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleDeleteRequest = (row) => {
    setInvoiceToDelete(row);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!invoiceToDelete) return;
    setIsDeleting(true);
    try {
      if (useLiveApi) {
        await invoiceApi.invoiceDelete(invoiceToDelete.invoiceID, {});
        await loadRangeData();
        await loadTrendOnly();
      } else {
        setInvoices((prev) => prev.filter((i) => i.invoiceID !== invoiceToDelete.invoiceID));
      }
    } catch {
      setBanner('Delete failed.');
    } finally {
      setIsDeleting(false);
      setDeleteConfirmOpen(false);
      setInvoiceToDelete(null);
    }
  };

  const handleExport = () => {
    const h = ['Invoice No', 'Date', 'Customer', 'Items', 'SubTotal', 'Tax%', 'TaxAmt', 'Total'];
    const lines = filteredInvoices.map((inv) =>
      [
        inv.invoiceNo,
        formatDisplayDate(inv.invoiceDate),
        inv.customerName,
        inv.itemsCount,
        inv.subTotal,
        inv.taxPercentage,
        inv.taxAmount,
        inv.invoiceAmount,
      ].join(',')
    );
    const blob = new Blob([`${h.join(',')}\n${lines.join('\n')}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'invoices.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const cardCount = useLiveApi ? metrics.invoiceCount : offlineTotals.count;
  const cardTotal = useLiveApi ? metrics.totalAmount : offlineTotals.total;

  return (
    <Box sx={{ maxWidth: '100%', borderTop: '1px solid #f0f0f0', pt: 0, mt: -3 }}>
      <Box
        sx={{
          px: { xs: 3, sm: 4 },
          py: 3,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
        }}
      >
        <Typography variant="h4" sx={{ fontWeight: 600, color: '#333', letterSpacing: '-0.3px', m: 0 }}>
          Invoices
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {['Today', 'Week', 'Month', 'Year', 'Custom'].map((f) => (
            <Button
              key={f}
              variant={filterMode === f ? 'contained' : 'outlined'}
              onClick={() => handleFilterClick(f)}
              disableElevation
              sx={{
                borderRadius: 6,
                textTransform: 'none',
                minWidth: 'auto',
                px: 2,
                py: 0.5,
                ...(filterMode === f
                  ? { bgcolor: '#1a1a1a', color: '#fff', borderColor: '#1a1a1a' }
                  : { color: '#666', borderColor: '#ebebeb' }),
              }}
            >
              {f}
            </Button>
          ))}
        </Box>
      </Box>

      {filterMode === 'Custom' && (
        <Box sx={{ px: { xs: 3, sm: 4 }, pb: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            type="date"
            label="From"
            InputLabelProps={{ shrink: true }}
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
          />
          <TextField
            size="small"
            type="date"
            label="To"
            InputLabelProps={{ shrink: true }}
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
          />
        </Box>
      )}

      {banner && (
        <Alert severity="warning" sx={{ mx: { xs: 3, sm: 4 }, mb: 2 }}>
          {banner}
        </Alert>
      )}

      <Divider sx={{ borderColor: '#f0f0f0' }} />

      <Box sx={{ px: { xs: 3, sm: 4 }, py: 3 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ border: '1px solid #eaeaea', boxShadow: '0px 2px 4px rgba(0,0,0,0.02)', borderRadius: 2, p: 3, height: '100%' }}>
              <Typography variant="h3" sx={{ fontWeight: 600, color: '#333', mb: 1.5, mt: 1 }}>
                {loading ? '…' : cardCount}
              </Typography>
              <Typography variant="body2" sx={{ color: '#888', fontWeight: 500 }}>
                Number of Invoices
              </Typography>
              <Typography variant="caption" sx={{ color: '#aaa', mt: 0.5, display: 'block' }}>
                {range.label}
              </Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ border: '1px solid #eaeaea', boxShadow: '0px 2px 4px rgba(0,0,0,0.02)', borderRadius: 2, p: 3, height: '100%' }}>
              <Typography variant="h4" sx={{ fontWeight: 600, color: '#333', mb: 2, mt: 1.5 }}>
                {loading ? '…' : formatMoney(cardTotal)}
              </Typography>
              <Typography variant="body2" sx={{ color: '#888', fontWeight: 500 }}>
                Total Invoice Amount
              </Typography>
              <Typography variant="caption" sx={{ color: '#aaa', mt: 0.5, display: 'block' }}>
                {range.label}
              </Typography>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ border: '1px solid #eaeaea', boxShadow: '0px 2px 4px rgba(0,0,0,0.02)', borderRadius: 2, p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="body2" sx={{ color: '#888', fontWeight: 500, mb: 1 }}>
                Last 12 Months
              </Typography>
              <Box sx={{ flexGrow: 1, minHeight: 140 }}>
                {trendChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={140}>
                    <LineChart data={trendChartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 10 }} width={40} />
                      <RTooltip formatter={(v, name, p) => [formatMoney(p.payload.amountSum), 'Amount']} labelFormatter={(l) => l} />
                      <Line type="monotone" dataKey="amountSum" stroke="#1565c0" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ flexGrow: 1, bgcolor: '#fbfbfb', border: '1px dashed #ebebeb', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 1, minHeight: 120 }}>
                    <Typography variant="caption" sx={{ color: '#bbb' }}>
                      Line Chart: Monthly Revenue
                    </Typography>
                  </Box>
                )}
              </Box>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ border: '1px solid #eaeaea', boxShadow: '0px 2px 4px rgba(0,0,0,0.02)', borderRadius: 2, p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="body2" sx={{ color: '#888', fontWeight: 500, mb: 1 }}>
                Top 5 Items
              </Typography>
              <Box sx={{ flexGrow: 1, minHeight: 140 }}>
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={140}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={50} label={({ name }) => name}>
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <RTooltip formatter={(v) => formatMoney(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ flexGrow: 1, bgcolor: '#fbfbfb', border: '1px dashed #ebebeb', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 1, minHeight: 120 }}>
                    <Typography variant="caption" sx={{ color: '#bbb' }}>
                      Pie Chart: Item Distribution
                    </Typography>
                  </Box>
                )}
              </Box>
            </Card>
          </Grid>
        </Grid>
      </Box>

      <Box
        sx={{
          px: { xs: 3, sm: 4 },
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 2,
          mb: 3,
        }}
      >
        <TextField
          placeholder="Search Invoice No, Customer..."
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{
            width: { xs: '100%', sm: 320 },
            '& .MuiOutlinedInput-root': { borderRadius: 6, bgcolor: 'white', '& fieldset': { borderColor: '#eaeaea' } },
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#aaa', fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
        />
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/invoices/new')}
            disableElevation
            sx={{ bgcolor: '#1a1a1a', textTransform: 'none', borderRadius: 6, px: 2, py: 0.7, '&:hover': { bgcolor: '#333' } }}
          >
            New Invoice
          </Button>
          <Button
            variant="outlined"
            startIcon={<ExportIcon sx={{ color: '#555' }} />}
            onClick={handleExport}
            sx={{ color: '#333', borderColor: '#eaeaea', bgcolor: '#fff', textTransform: 'none', borderRadius: 6, px: 2, '&:hover': { bgcolor: '#fafafa', borderColor: '#ccc' } }}
          >
            Export
          </Button>
          <Button
            variant="outlined"
            onClick={(e) => setAnchorEl(e.currentTarget)}
            startIcon={<ColumnIcon sx={{ fontSize: 20, color: '#555' }} />}
            sx={{ color: '#333', borderColor: '#eaeaea', bgcolor: '#fff', textTransform: 'none', borderRadius: 6, px: 2, '&:hover': { bgcolor: '#fafafa', borderColor: '#ccc' } }}
          >
            Columns
          </Button>
        </Box>
      </Box>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        {Object.keys(columns).map((key) => (
          <MenuItem
            key={key}
            onClick={(e) => {
              e.stopPropagation();
              setColumns({ ...columns, [key]: !columns[key] });
            }}
          >
            <FormControlLabel control={<Checkbox checked={columns[key]} size="small" />} label={key} sx={{ m: 0 }} />
          </MenuItem>
        ))}
      </Menu>

      <Box sx={{ px: { xs: 3, sm: 4 }, pb: 4 }}>
        <Card sx={{ border: '1px solid #eaeaea', boxShadow: 'none', borderRadius: 2, overflow: 'hidden' }}>
          {loading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress size={28} />
            </Box>
          )}
          <TableContainer>
            <Table>
              <TableHead sx={{ borderBottom: '1px solid #f8f8f8' }}>
                <TableRow>
                  {columns.invoiceNo && (
                    <TableCell sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', pl: 3, borderBottom: 'none', cursor: 'pointer' }} onClick={() => toggleSort('invoiceNo')}>
                      Invoice No
                    </TableCell>
                  )}
                  {columns.date && (
                    <TableCell sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', borderBottom: 'none', cursor: 'pointer' }} onClick={() => toggleSort('invoiceDate')}>
                      Date
                    </TableCell>
                  )}
                  {columns.customer && (
                    <TableCell sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', borderBottom: 'none', width: '20%', cursor: 'pointer' }} onClick={() => toggleSort('customerName')}>
                      Customer
                    </TableCell>
                  )}
                  {columns.items && <TableCell sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', borderBottom: 'none' }}>Items</TableCell>}
                  {columns.subTotal && (
                    <TableCell sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', borderBottom: 'none', cursor: 'pointer' }} onClick={() => toggleSort('subTotal')}>
                      Sub Total
                    </TableCell>
                  )}
                  {columns.taxPct && (
                    <TableCell sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', borderBottom: 'none', cursor: 'pointer' }} onClick={() => toggleSort('taxPercentage')}>
                      Tax %
                    </TableCell>
                  )}
                  {columns.taxAmt && (
                    <TableCell sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', borderBottom: 'none', cursor: 'pointer' }} onClick={() => toggleSort('taxAmount')}>
                      Tax Amt
                    </TableCell>
                  )}
                  {columns.total && (
                    <TableCell sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', borderBottom: 'none', cursor: 'pointer' }} onClick={() => toggleSort('invoiceAmount')}>
                      Total
                    </TableCell>
                  )}
                  {columns.actions && (
                    <TableCell align="center" sx={{ color: '#777', fontWeight: 500, fontSize: '0.85rem', width: 120, pr: 3, borderBottom: 'none' }}>
                      Actions
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredInvoices.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={9} sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
                      No invoices found
                    </TableCell>
                  </TableRow>
                )}
                {filteredInvoices.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((inv) => (
                  <TableRow key={inv.invoiceID} sx={{ '& td': { py: 2.2, borderTop: '1px solid #f4f4f4', borderBottom: 'none' }, '&:hover': { bgcolor: '#fbfbfb' } }}>
                    {columns.invoiceNo && (
                      <TableCell sx={{ pl: 3, fontWeight: 600, color: '#333', fontSize: '0.875rem' }}>{inv.invoiceNo}</TableCell>
                    )}
                    {columns.date && (
                      <TableCell sx={{ color: '#444', fontSize: '0.875rem' }}>{formatDisplayDate(inv.invoiceDate)}</TableCell>
                    )}
                    {columns.customer && <TableCell sx={{ color: '#666', fontSize: '0.875rem' }}>{inv.customerName}</TableCell>}
                    {columns.items && <TableCell sx={{ color: '#666', fontSize: '0.875rem' }}>{inv.itemsCount}</TableCell>}
                    {columns.subTotal && <TableCell sx={{ color: '#666', fontSize: '0.875rem' }}>{formatMoney(inv.subTotal)}</TableCell>}
                    {columns.taxPct && <TableCell sx={{ color: '#666', fontSize: '0.875rem' }}>{inv.taxPercentage.toFixed(2)}</TableCell>}
                    {columns.taxAmt && <TableCell sx={{ color: '#666', fontSize: '0.875rem' }}>{formatMoney(inv.taxAmount)}</TableCell>}
                    {columns.total && (
                      <TableCell sx={{ fontWeight: 600, color: '#333', fontSize: '0.875rem' }}>{formatMoney(inv.invoiceAmount)}</TableCell>
                    )}
                    {columns.actions && (
                      <TableCell align="center" sx={{ pr: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5 }}>
                          <IconButton size="small" onClick={() => navigate(`/invoices/edit/${inv.invoiceID}`)} sx={{ color: '#888' }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => window.open(`/invoices/print/${inv.invoiceID}`, '_blank')} sx={{ color: '#888' }}>
                            <PrintIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => handleDeleteRequest(inv)} sx={{ color: '#888' }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={filteredInvoices.length}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 25]}
            sx={{ borderTop: '1px solid #eaeaea', color: '#666', '.MuiTablePagination-selectLabel': { mb: 0 } }}
          />
        </Card>
      </Box>

      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle sx={{ fontWeight: 600 }}>Confirm Deletion</DialogTitle>
        <DialogContent>
          <DialogContentText>Are you sure you want to permanently delete this invoice?</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteConfirmOpen(false)} sx={{ color: '#666' }}>
            Cancel
          </Button>
          <Button onClick={confirmDelete} color="error" variant="contained" disableElevation disabled={isDeleting}>
            {isDeleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default InvoiceList;
