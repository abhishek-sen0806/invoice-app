import React from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Typography, Container, Link } from '@mui/material';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';

const AuthLayout = () => {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#f0f0f0',
      }}
    >
      <Box sx={{ bgcolor: 'white', pt: { xs: 2, sm: 2 }, pb: 1, display: 'flex', justifyContent: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ReceiptLongIcon sx={{ color: 'text.primary', fontSize: 28 }} />
          <Typography variant="h6" component="div" sx={{ fontWeight: 600, letterSpacing: 0.2 }}>
            InvoiceApp
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          py: { xs: 2, sm: 4 },
          px: 2,
        }}
      >
        <Container maxWidth="lg" disableGutters sx={{ px: { xs: 0, sm: 2 } }}>
          <Outlet />
        </Container>
      </Box>

      <Box sx={{bgcolor: 'white', py: 2.5, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          © 2026 InvoiceApp. All rights reserved.
        </Typography>
          <Box
          sx={{
            mt: 1,
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Link href="#" underline="hover" color="text.secondary" variant="body2">
            Privacy Policy
          </Link>
          <Link href="#" underline="hover" color="text.secondary" variant="body2">
            Terms of Service
          </Link>
          <Link href="#" underline="hover" color="text.secondary" variant="body2">
            Support
          </Link>
        </Box>
      </Box>
    </Box>
  );
};

export default AuthLayout;
