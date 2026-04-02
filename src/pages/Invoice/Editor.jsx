import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  Grid,
  TextField,
  Select,
  MenuItem,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Add as AddIcon, FileCopyOutlined as CopyIcon, DeleteOutline as DeleteIcon } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { isApiConfigured } from '../../api/config';
import { getToken } from '../../utils/authStorage';
import * as invoiceApi from '../../api/invoice';
import * as itemApi from '../../api/item';
import { apiErrorMessage } from '../../api/http';
import { formatMoney } from '../../utils/formatMoney';

const createEmptyLine = () => ({
  id: `${Date.now()}-${Math.random()}`,
  itemId: '',
  description: '',
  qty: '',
  rate: '',
  discount: '',
});

const mockLookup = [
  { itemID: 1, itemName: 'Wireless Headphones', salesRate: 199.99, discountPct: 5.0 },
  { itemID: 2, itemName: 'Design Consultation', salesRate: 150.0, discountPct: 0 },
  { itemID: 3, itemName: 'Office Chair', salesRate: 299.99, discountPct: 10.0 },
];

const InvoiceEditor = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const useLiveApi = isApiConfigured() && Boolean(getToken());

  const [lookup, setLookup] = useState(mockLookup);
  const [loadError, setLoadError] = useState('');
  const [loadingInvoice, setLoadingInvoice] = useState(false);

  const [invoiceID, setInvoiceID] = useState(null);
  const [updatedOnPrev, setUpdatedOnPrev] = useState(null);

  const [header, setHeader] = useState({
    invoiceNo: '',
    date: new Date().toISOString().split('T')[0],
    customer: '',
    city: '',
    address: '',
    notes: '',
  });

  const [lines, setLines] = useState([createEmptyLine()]);
  const [selectedLineIdx, setSelectedLineIdx] = useState(0);

  const [taxPct, setTaxPct] = useState('0.00');
  const [taxAmt, setTaxAmt] = useState('0.00');

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calculatedLines = useMemo(() => {
    return lines.map((line) => {
      const q = parseFloat(line.qty) || 0;
      const r = parseFloat(line.rate) || 0;
      const d = parseFloat(line.discount) || 0;
      const amount = q * r - q * r * (d / 100);
      return { ...line, amount: amount > 0 ? amount : 0 };
    });
  }, [lines]);

  const subTotal = useMemo(() => calculatedLines.reduce((sum, line) => sum + line.amount, 0), [calculatedLines]);

  const invoiceTotal = subTotal + (parseFloat(taxAmt) || 0);

  useEffect(() => {
    const p = parseFloat(taxPct);
    if (Number.isNaN(p)) return;
    if (subTotal <= 0) {
      setTaxAmt('0.00');
      return;
    }
    setTaxAmt((Math.round((subTotal * p) / 100 * 100) / 100).toFixed(2));
    // Intentionally only when line subtotals change; % field updates amt via handlers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTotal]);

  const loadLookup = useCallback(async () => {
    if (!useLiveApi) return;
    try {
      const rows = await itemApi.itemGetLookupList();
      if (rows.length) {
        setLookup(
          rows.map((r) => ({
            itemID: r.itemID,
            itemName: r.itemName,
            salesRate: Number(r.salesRate) || 0,
            discountPct: Number(r.discountPct) || 0,
          }))
        );
      }
    } catch {
      /* keep mock */
    }
  }, [useLiveApi]);

  useEffect(() => {
    loadLookup();
  }, [loadLookup]);

  useEffect(() => {
    if (!isEditing || !useLiveApi) return;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) return;

    let cancelled = false;
    (async () => {
      setLoadingInvoice(true);
      setLoadError('');
      try {
        const inv = await invoiceApi.invoiceGetOne(numId);
        if (cancelled) return;
        setInvoiceID(inv.invoiceID);
        setUpdatedOnPrev(inv.updatedOn ?? null);
        setHeader({
          invoiceNo: inv.invoiceNo != null ? String(inv.invoiceNo) : '',
          date: inv.invoiceDate ? String(inv.invoiceDate).slice(0, 10) : new Date().toISOString().split('T')[0],
          customer: inv.customerName || '',
          city: inv.city || '',
          address: inv.address || '',
          notes: inv.notes || '',
        });
        setTaxPct(inv.taxPercentage != null ? String(inv.taxPercentage) : '0.00');
        setTaxAmt(inv.taxAmount != null ? String(inv.taxAmount) : '0.00');
        const mapped =
          inv.lines?.map((ln) => ({
            id: `${ln.rowNo}-${Math.random()}`,
            itemId: ln.itemID ?? '',
            description: ln.description ?? '',
            qty: ln.quantity != null ? String(ln.quantity) : '',
            rate: ln.rate != null ? String(ln.rate) : '',
            discount: ln.discountPct != null ? String(ln.discountPct) : '',
          })) || [];
        setLines(mapped.length ? mapped : [createEmptyLine()]);
      } catch (e) {
        if (!cancelled) setLoadError(apiErrorMessage(e, 'Could not load invoice.'));
      } finally {
        if (!cancelled) setLoadingInvoice(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isEditing, useLiveApi]);

  const handleHeaderChange = (e) => {
    const { name, value } = e.target;
    setHeader((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleLineChange = (index, field, value) => {
    const newLines = [...lines];
    if (field === 'itemId') {
      const num = value === '' ? '' : Number(value);
      const row = { ...newLines[index], itemId: num === '' ? '' : num };
      const item = lookup.find((i) => i.itemID === num);
      if (item) {
        row.description = '';
        row.rate = String(item.salesRate);
        row.discount = String(item.discountPct ?? 0);
      }
      newLines[index] = row;
    } else {
      newLines[index] = { ...newLines[index], [field]: value };
    }
    setLines(newLines);
  };

  const handleAddRow = () => {
    setLines([...lines, createEmptyLine()]);
    setSelectedLineIdx(lines.length);
  };

  const handleCopyRow = () => {
    if (selectedLineIdx >= 0 && selectedLineIdx < lines.length) {
      const rowToCopy = lines[selectedLineIdx];
      setLines([...lines, { ...rowToCopy, id: `${Date.now()}-${Math.random()}` }]);
      setSelectedLineIdx(lines.length);
    }
  };

  const handleDeleteRow = () => {
    if (lines.length > 1 && selectedLineIdx >= 0 && selectedLineIdx < lines.length) {
      const newLines = lines.filter((_, idx) => idx !== selectedLineIdx);
      setLines(newLines);
      setSelectedLineIdx(Math.max(0, selectedLineIdx - 1));
    }
  };

  const handleTaxPctChange = (e) => {
    const raw = e.target.value;
    setTaxPct(raw);
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed) && parsed >= 0 && subTotal > 0) {
      setTaxAmt((Math.round((subTotal * parsed) / 100 * 100) / 100).toFixed(2));
    } else if (!Number.isNaN(parsed) && subTotal <= 0) {
      setTaxAmt('0.00');
    }
  };

  const handleTaxAmtChange = (e) => {
    const raw = e.target.value;
    setTaxAmt(raw);
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      if (subTotal > 0) {
        setTaxPct(((parsed * 100) / subTotal).toFixed(2));
      } else {
        setTaxPct('0.00');
      }
    } else {
      setTaxPct('0.00');
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!header.customer.trim()) newErrors.customer = 'Enter name.';
    if (!header.date.trim()) newErrors.date = 'Pick a date.';

    let hasValidLine = false;
    lines.forEach((line, idx) => {
      if (line.itemId === '' || line.itemId == null) newErrors[`item_${idx}`] = 'Pick an item.';
      const q = parseFloat(line.qty);
      if (Number.isNaN(q) || q < 0) newErrors[`qty_${idx}`] = 'Qty must be ≥ 0.';
      const r = parseFloat(line.rate);
      if (Number.isNaN(r) || r < 0) newErrors[`rate_${idx}`] = 'Rate must be ≥ 0.';
      const d = parseFloat(line.discount);
      if (!Number.isNaN(d) && (d < 0 || d > 100)) newErrors[`discount_${idx}`] = 'Disc 0-100.';
      if (!Number.isNaN(q) && q > 0) hasValidLine = true;
    });

    if (!hasValidLine) {
      newErrors.general = 'Add at least one line with Qty > 0.';
    }

    const tp = parseFloat(taxPct);
    if (!Number.isNaN(tp) && (tp < 0 || tp > 100)) newErrors.tax = 'Tax % 0–100.';
    const ta = parseFloat(taxAmt);
    if (!Number.isNaN(ta) && ta < 0) newErrors.taxAmt = 'Tax amt must be ≥0.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const buildPayload = () => {
    const rawNo = parseInt(header.invoiceNo.replace(/\D/g, ''), 10) || 0;
    const invoiceNo = Number.isNaN(rawNo) ? null : rawNo;
    const linePayload = calculatedLines.map((line, idx) => ({
      rowNo: idx + 1,
      itemID: typeof line.itemId === 'number' ? line.itemId : parseInt(line.itemId, 10),
      description: line.description || '',
      quantity: parseFloat(line.qty) || 0,
      rate: parseFloat(line.rate) || 0,
      discountPct: parseFloat(line.discount) || 0,
    }));


    return {
      invoiceNo,
      invoiceDate: header.date,
      customerName: header.customer.trim(),
      address: header.address?.trim() || null,
      city: header.city?.trim() || null,
      taxPercentage: parseFloat(taxPct) || 0,
      notes: header.notes?.trim() || null,
      lines: linePayload,
    };
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    if (!useLiveApi) {
      setIsSubmitting(true);
      await new Promise((r) => setTimeout(r, 500));
      setIsSubmitting(false);
      navigate('/invoices');
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    try {
      const base = buildPayload();
      if (isEditing && invoiceID != null) {
        await invoiceApi.invoiceUpdate({
          ...base,
          invoiceID,
          updatedOn: updatedOnPrev,
        });
      } else {
        await invoiceApi.invoiceInsert(base);
      }
      navigate('/invoices');
    } catch (err) {
      const msg = apiErrorMessage(err, 'Failed to save invoice.');
      if (err.response?.status === 412) {
        setErrors({ general: 'Invoice changed. Reload.' });
      } else if (err.response?.status === 409) {
        setErrors({ general: msg || 'Invoice no exists.' });
      } else {
        setErrors({ general: msg });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleAddRow();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const inputStyle = {
    '& .MuiOutlinedInput-root': { borderRadius: 2, bgcolor: '#fff', '& fieldset': { borderColor: '#e4e4e7' } },
    '& .MuiInputBase-input': { fontSize: '0.9rem', color: '#333' },
  };

  if (loadingInvoice) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 240 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: '100vw', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 4, py: 2, bgcolor: '#fff', borderBottom: '1px solid #eaeaea' }}>
        <Typography variant="h5" sx={{ fontWeight: 600, color: '#333', letterSpacing: '-0.3px' }}>
          {isEditing ? 'Edit Invoice' : 'New Invoice'}
        </Typography>
        <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
          <Button onClick={() => navigate('/invoices')} sx={{ color: '#666', textTransform: 'none', fontWeight: 500 }}>
            Cancel
          </Button>
          <Button
            onClick={() => handleSubmit()}
            disabled={isSubmitting}
            variant="contained"
            color="primary"
            disableElevation
            sx={{ px: 3, py: 0.8, textTransform: 'none', borderRadius: 1.5 }}
          >
            {isSubmitting ? 'Saving...' : 'Save'}
          </Button>
        </Box>
      </Box>

      <Box sx={{ flexGrow: 1, bgcolor: '#fafafa', p: { xs: 2, sm: 4 }, overflowY: 'auto' }}>
        <Box sx={{ maxWidth: 1200, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
          {loadError && (
            <Alert severity="error" onClose={() => setLoadError('')}>
              {loadError}
            </Alert>
          )}
          {errors.general && (
            <Typography color="error" variant="body2" sx={{ bgcolor: '#fee2e2', p: 1.5, borderRadius: 2, px: 2 }}>
              {errors.general}
            </Typography>
          )}

          <Card sx={{ p: { xs: 2, sm: 4 }, borderRadius: 2, border: '1px solid #eaeaea', boxShadow: 'none' }}>
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#444', mb: 3, fontSize: '1rem' }}>
              Invoice Details
            </Typography>
            <Grid container spacing={4}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: '#666', mb: 1 }}>
                    Invoice No
                  </Typography>
                  <TextField fullWidth size="small" placeholder="INV-001" name="invoiceNo" value={header.invoiceNo} onChange={handleHeaderChange} sx={inputStyle} />
                  <Typography variant="caption" sx={{ color: '#aaa', mt: 0.5, display: 'block' }}>
                    Auto next available number
                  </Typography>
                </Box>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: '#666', mb: 1 }}>
                    Customer Name *
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Enter customer name"
                    name="customer"
                    value={header.customer}
                    onChange={handleHeaderChange}
                    error={Boolean(errors.customer)}
                    helperText={errors.customer}
                    sx={inputStyle}
                  />
                </Box>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: '#666', mb: 1 }}>
                    Address
                  </Typography>
                  <TextField fullWidth size="small" placeholder="Enter address" name="address" value={header.address} onChange={handleHeaderChange} multiline rows={3} sx={inputStyle} />
                </Box>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: '#666', mb: 1 }}>
                    Invoice Date *
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    name="date"
                    value={header.date}
                    onChange={handleHeaderChange}
                    error={Boolean(errors.date)}
                    helperText={errors.date}
                    sx={inputStyle}
                    InputLabelProps={{ shrink: true }}
                  />
                </Box>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: '#666', mb: 1 }}>
                    City
                  </Typography>
                  <TextField fullWidth size="small" placeholder="Enter city" name="city" value={header.city} onChange={handleHeaderChange} sx={inputStyle} />
                </Box>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: '#666', mb: 1 }}>
                    Notes
                  </Typography>
                  <TextField fullWidth size="small" placeholder="Additional notes" name="notes" value={header.notes} onChange={handleHeaderChange} multiline rows={3} sx={inputStyle} />
                </Box>
              </Grid>
            </Grid>
          </Card>

          <Card sx={{ p: { xs: 2, sm: 4 }, borderRadius: 2, border: '1px solid #eaeaea', boxShadow: 'none', overflowX: 'auto' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: '#444', fontSize: '1rem' }}>
                Line Items
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button variant="outlined" startIcon={<AddIcon />} onClick={handleAddRow} size="small" sx={{ textTransform: 'none', color: '#555', borderColor: '#e4e4e7', bgcolor: '#fff' }}>
                  Add Row
                </Button>
                <Button variant="outlined" startIcon={<CopyIcon sx={{ fontSize: 16 }} />} onClick={handleCopyRow} size="small" sx={{ textTransform: 'none', color: '#555', borderColor: '#e4e4e7', bgcolor: '#fff' }}>
                  Copy
                </Button>
                <Button variant="outlined" startIcon={<DeleteIcon sx={{ fontSize: 16 }} />} onClick={handleDeleteRow} size="small" sx={{ textTransform: 'none', color: '#555', borderColor: '#e4e4e7', bgcolor: '#fff' }}>
                  Delete
                </Button>
              </Box>
            </Box>

            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: '#333', fontWeight: 600, borderBottom: 'none', width: '5%' }}>S.No</TableCell>
                  <TableCell sx={{ color: '#333', fontWeight: 600, borderBottom: 'none', width: '22%' }}>Item *</TableCell>
                  <TableCell sx={{ color: '#333', fontWeight: 600, borderBottom: 'none', width: '30%' }}>Description</TableCell>
                  <TableCell sx={{ color: '#333', fontWeight: 600, borderBottom: 'none', width: '10%' }}>Qty *</TableCell>
                  <TableCell sx={{ color: '#333', fontWeight: 600, borderBottom: 'none', width: '10%' }}>Rate *</TableCell>
                  <TableCell sx={{ color: '#333', fontWeight: 600, borderBottom: 'none', width: '10%' }}>Disc %</TableCell>
                  <TableCell align="right" sx={{ color: '#333', fontWeight: 600, borderBottom: 'none', width: '13%' }}>
                    Amount
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {calculatedLines.map((line, idx) => (
                  <TableRow
                    key={line.id}
                    onClick={() => setSelectedLineIdx(idx)}
                    sx={{
                      bgcolor: selectedLineIdx === idx ? '#fbfbfb' : 'transparent',
                      '& td': { borderBottom: 'none', py: 1.5, borderTop: '1px solid #f4f4f4' },
                    }}
                  >
                    <TableCell sx={{ color: '#555', fontSize: '0.85rem' }}>{idx + 1}</TableCell>
                    <TableCell>
                      <Select
                        fullWidth
                        size="small"
                        value={line.itemId === '' || line.itemId == null ? '' : String(line.itemId)}
                        displayEmpty
                        onChange={(e) => handleLineChange(idx, 'itemId', e.target.value)}
                        error={Boolean(errors[`item_${idx}`])}
                        sx={{ bgcolor: '#fff', fontSize: '0.85rem' }}
                      >
                        <MenuItem value="" disabled>
                          <Typography variant="body2" color="text.secondary">
                            Select item...
                          </Typography>
                        </MenuItem>
                        {lookup.map((i) => (
                          <MenuItem key={i.itemID} value={i.itemID}>
                            {i.itemName}
                          </MenuItem>
                        ))}
                      </Select>
                      {errors[`item_${idx}`] && (
                        <Typography variant="caption" color="error">
                          {errors[`item_${idx}`]}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="Description"
                        value={line.description}
                        onChange={(e) => handleLineChange(idx, 'description', e.target.value)}
                        sx={{ ...inputStyle, '& input': { fontSize: '0.85rem' } }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="0.00"
                        value={line.qty}
                        onChange={(e) => handleLineChange(idx, 'qty', e.target.value)}
                        error={Boolean(errors[`qty_${idx}`])}
                        inputProps={{ style: { textAlign: 'right', fontSize: '0.85rem' } }}
                        sx={inputStyle}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="0.00"
                        value={line.rate}
                        onChange={(e) => handleLineChange(idx, 'rate', e.target.value)}
                        error={Boolean(errors[`rate_${idx}`])}
                        inputProps={{ style: { textAlign: 'right', fontSize: '0.85rem' } }}
                        sx={inputStyle}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="0.00"
                        value={line.discount}
                        onChange={(e) => handleLineChange(idx, 'discount', e.target.value)}
                        error={Boolean(errors[`discount_${idx}`])}
                        inputProps={{ style: { textAlign: 'right', fontSize: '0.85rem' } }}
                        sx={inputStyle}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, color: '#333' }}>
                      {formatMoney(line.amount)}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow sx={{ bgcolor: '#fbfbfb' }}>
                  <TableCell colSpan={6} align="right" sx={{ py: 2, borderBottom: 'none', borderTop: '1px solid #eaeaea', color: '#666', fontWeight: 500 }}>
                    Subtotal:
                  </TableCell>
                  <TableCell align="right" sx={{ py: 2, borderBottom: 'none', borderTop: '1px solid #eaeaea', color: '#333', fontWeight: 600 }}>
                    {formatMoney(subTotal)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>

          <Card sx={{ p: { xs: 2, sm: 4 }, borderRadius: 2, border: '1px solid #eaeaea', boxShadow: 'none', display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between' }}>
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#444', fontSize: '1rem', mb: { xs: 3, md: 0 } }}>
              Invoice Totals
            </Typography>
            <Box sx={{ width: { xs: '100%', md: 400 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>
                  Sub Total
                </Typography>
                <Box sx={{ bgcolor: '#fafafa', px: 2, py: 1, borderRadius: 1.5, minWidth: 120, textAlign: 'right' }}>
                  <Typography variant="body2" fontWeight={600} color="#333">
                    {formatMoney(subTotal)}
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>
                  Tax
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <TextField
                    size="small"
                    value={taxPct}
                    onChange={handleTaxPctChange}
                    error={Boolean(errors.tax)}
                    inputProps={{ style: { textAlign: 'right', fontSize: '0.85rem' } }}
                    InputProps={{ endAdornment: <Typography variant="caption" sx={{ color: '#999', ml: 0.5 }}>%</Typography> }}
                    sx={{ width: 88, ...inputStyle }}
                  />
                  <TextField
                    size="small"
                    value={taxAmt}
                    onChange={handleTaxAmtChange}
                    error={Boolean(errors.taxAmt)}
                    inputProps={{ style: { textAlign: 'right', fontSize: '0.85rem' } }}
                    sx={{ width: 120, ...inputStyle }}
                  />
                </Box>
              </Box>
              {subTotal <= 0 && (
                <Typography variant="caption" color="text.secondary">
                  No tax on zero.
                </Typography>
              )}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#f4f4f5', borderRadius: 2, px: 3, py: 2.5, mt: 1 }}>
                <Typography variant="body1" sx={{ color: '#444', fontWeight: 500 }}>
                  Invoice Amount
                </Typography>
                <Typography variant="h5" fontWeight={600} color="#1a1a1a">
                  {formatMoney(invoiceTotal)}
                </Typography>
              </Box>
            </Box>
          </Card>
          <Box sx={{ pb: 6 }} />
        </Box>
      </Box>
    </Box>
  );
};

export default InvoiceEditor;
