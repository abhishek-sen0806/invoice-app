import React from 'react';
import { Box, Typography, Card, Grid, Divider, Table, TableBody, TableCell, TableHead, TableRow, Button } from '@mui/material';
import { Print as PrintIcon, ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';

const InvoicePrint = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const handlePrint = () => {
    window.print();
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f0f2f5', py: 4 }}>
      {/* Action Bar (Hidden when printing) */}
      <Box 
        sx={{ 
          maxWidth: 900, mx: 'auto', mb: 4, display: 'flex', 
          justifyContent: 'space-between', alignItems: 'center',
          '@media print': { display: 'none' }
        }}
      >
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/invoices')}>
          Back to Invoices
        </Button>
        <Button variant="contained" color="primary" startIcon={<PrintIcon />} onClick={handlePrint} disableElevation>
          Print / Save PDF
        </Button>
      </Box>

      {/* A4 Size Paper Card */}
      <Card 
        sx={{ 
          maxWidth: 900, 
          mx: 'auto', 
          p: 6, 
          bgcolor: 'white', 
          minHeight: 1122, // Approximate A4 height in pixels
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          '@media print': { 
            boxShadow: 'none', 
            p: 0, 
            m: 0, 
            width: '100%', 
            minHeight: 'auto',
            border: 'none',
            pageBreakInside: 'avoid'
          }
        }}
      >
        {/* Header */}
        <Grid container justifyContent="space-between" alignItems="flex-start" sx={{ mb: 6 }}>
          <Grid item>
            {/* Logo placeholder */}
            <Box sx={{ width: 120, height: 60, bgcolor: '#4f5052', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 1, mb: 2 }}>
              <Typography variant="h6" fontWeight={700}>YourLogo</Typography>
            </Box>
            <Typography variant="body1" fontWeight={600}>InvoiceApp Company Inc.</Typography>
            <Typography variant="body2" color="text.secondary">123 Tech Boulevard</Typography>
            <Typography variant="body2" color="text.secondary">San Francisco, CA 94107</Typography>
            <Typography variant="body2" color="text.secondary">support@invoiceapp.com</Typography>
          </Grid>
          <Grid item sx={{ textAlign: 'right' }}>
            <Typography variant="h3" color="primary.main" fontWeight={700} sx={{ mb: 1, textTransform: 'uppercase' }}>Invoice</Typography>
            <Typography variant="body1" fontWeight={500}># {id ? `Invoice ${id}` : 'INV-2025-001'}</Typography>
            <Typography variant="body2" color="text.secondary">Issue Date: Jan 15, 2025</Typography>
            <Typography variant="body2" color="text.secondary">Due Date: Feb 14, 2025</Typography>
          </Grid>
        </Grid>

        <Divider sx={{ mb: 6 }} />

        {/* Billing Info */}
        <Grid container spacing={6} sx={{ mb: 6 }}>
          <Grid item xs={6}>
            <Typography variant="subtitle2" color="primary.main" fontWeight={600} gutterBottom sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>Billed To</Typography>
            <Typography variant="h6" fontWeight={600}>Acme Corp</Typography>
            <Typography variant="body2" color="text.secondary">billing@acmecorp.com</Typography>
            <Typography variant="body2" color="text.secondary">123 Business Rd, Tech City, USA</Typography>
          </Grid>
        </Grid>

        {/* Items Table */}
        <Table sx={{ mb: 6, '& th, & td': { borderColor: '#e0e0e0' } }}>
          <TableHead sx={{ bgcolor: '#f5f5f5' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, py: 2 }}>Description</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 2 }} align="center">Qty</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 2 }} align="right">Rate</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 2 }} align="right">Amount</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell sx={{ py: 2 }}>
                <Typography variant="body1" fontWeight={500}>Web Development Services</Typography>
                <Typography variant="body2" color="text.secondary">Full stack development for new e-commerce platform</Typography>
              </TableCell>
              <TableCell align="center" sx={{ py: 2 }}>1</TableCell>
              <TableCell align="right" sx={{ py: 2 }}>$1,000.00</TableCell>
              <TableCell align="right" sx={{ py: 2 }}><Typography fontWeight={600}>$1,000.00</Typography></TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ py: 2 }}>
                <Typography variant="body1" fontWeight={500}>SEO Optimization</Typography>
                <Typography variant="body2" color="text.secondary">Monthly SEO package and keyword tracking</Typography>
              </TableCell>
              <TableCell align="center" sx={{ py: 2 }}>1</TableCell>
              <TableCell align="right" sx={{ py: 2 }}>$500.00</TableCell>
              <TableCell align="right" sx={{ py: 2 }}><Typography fontWeight={600}>$500.00</Typography></TableCell>
            </TableRow>
          </TableBody>
        </Table>

        {/* Totals Box */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 8 }}>
          <Box sx={{ width: 350, pt: 2, borderTop: '2px solid #e0e0e0' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">Subtotal</Typography>
              <Typography variant="body1" fontWeight={500}>$1,500.00</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1" color="text.secondary">Discount (0%)</Typography>
              <Typography variant="body1" fontWeight={500}>$0.00</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2, pb: 2, borderBottom: '1px solid #e0e0e0' }}>
              <Typography variant="body1" color="text.secondary">Tax (10%)</Typography>
              <Typography variant="body1" fontWeight={500}>$150.00</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" fontWeight={600}>Total Due</Typography>
              <Typography variant="h5" color="primary.main" fontWeight={700}>$1,650.00</Typography>
            </Box>
          </Box>
        </Box>

        {/* Footer Notes */}
        <Box sx={{ mt: 'auto', pt: 4, borderTop: '1px solid #e0e0e0' }}>
          <Typography variant="subtitle2" fontWeight={600} gutterBottom>Notes / Terms & Conditions</Typography>
          <Typography variant="body2" color="text.secondary">
            Payment is due within 30 days. Please include the invoice number on your check. 
            Late payments are subject to a 1.5% monthly fee. Thank you for your business!
          </Typography>
        </Box>
      </Card>
    </Box>
  );
};

export default InvoicePrint;
