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
  Avatar,
  Tooltip,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  FileDownloadOutlined as ExportIcon,
  ViewColumnOutlined as ColumnIcon,
  PhotoCamera,
  EditOutlined as EditIcon,
  DeleteOutline as DeleteIcon,
  UnfoldMore as SortIcon,
} from '@mui/icons-material';
import ItemMasterEditorPopup from './Editor';
import { isApiConfigured } from '../../api/config';
import { getToken } from '../../utils/authStorage';
import * as itemApi from '../../api/item';
import { formatMoney } from '../../utils/formatMoney';

const mockItems = [
  {
    id: 1,
    itemID: 1,
    name: 'Wireless Headphones',
    description: 'Premium noise-cancelling wireless headphones with 30-hour battery life',
    rate: 199.99,
    discount: 5.0,
    imgUrl: '',
    updatedOn: null,
  },
  {
    id: 2,
    itemID: 2,
    name: 'Design Consultation',
    description: 'Professional design consultation service - hourly rate',
    rate: 150.0,
    discount: 0,
    imgUrl: '',
    updatedOn: null,
  },
  {
    id: 3,
    itemID: 3,
    name: 'Office Chair',
    description: 'Ergonomic office chair with lumbar support and adjustable height',
    rate: 299.99,
    discount: 10.0,
    imgUrl: '',
    updatedOn: null,
  },
];

function mapApiRow(r) {
  return {
    id: r.itemID,
    itemID: r.itemID,
    name: r.itemName,
    description: r.description ?? '',
    rate: Number(r.salesRate) || 0,
    discount: Number(r.discountPct) || 0,
    imgUrl: '',
    updatedOn: r.updatedOn ?? null,
  };
}

const ItemMasterList = () => {
  const useLiveApi = isApiConfigured() && Boolean(getToken());

  const [items, setItems] = useState(mockItems);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [columns, setColumns] = useState({
    picture: true,
    name: true,
    description: true,
    rate: true,
    discount: true,
    actions: true,
  });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const refreshList = useCallback(async () => {
    if (!useLiveApi) {
      setLoadError('');
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const rows = await itemApi.itemGetList();
      const mapped = rows.map(mapApiRow);
      const thumbs = {};
      await Promise.all(
        mapped.map(async (row) => {
          try {
            const url = await itemApi.itemThumbnailUrl(row.itemID);
            if (url) thumbs[row.itemID] = url;
          } catch {
            /* ignore */
          }
        })
      );
      setItems(mapped.map((row) => ({ ...row, imgUrl: thumbs[row.itemID] || '' })));
    } catch {
      setLoadError('Could not load items. Showing sample data.');
      setItems(mockItems);
    } finally {
      setLoading(false);
    }
  }, [useLiveApi]);

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  const handleSortRequest = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredItems = useMemo(() => {
    let result = items.filter(
      (item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (sortConfig.key) {
      result = [...result].sort((a, b) => {
        const av = a[sortConfig.key];
        const bv = b[sortConfig.key];
        if (av < bv) return sortConfig.direction === 'asc' ? -1 : 1;
        if (av > bv) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [items, searchTerm, sortConfig]);

  const handleOpenEditor = (row = null) => {
    setEditingItem(row);
    setEditorOpen(true);
  };

  const handleCloseEditor = () => {
    setEditorOpen(false);
    setEditingItem(null);
  };

  const handleDeleteRequest = (row) => {
    setItemToDelete(row);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      if (useLiveApi) {
        await itemApi.itemDelete(itemToDelete.itemID);
        await refreshList();
      } else {
        setItems((prev) => prev.filter((i) => i.id !== itemToDelete.id));
      }
    } catch {
      setLoadError('Delete failed.');
    } finally {
      setIsDeleting(false);
      setDeleteConfirmOpen(false);
      setItemToDelete(null);
    }
  };

   const handleExport = () => {
    const header = ['Item Name', 'Description', 'Sale Rate', 'Discount %'];

    const rows = filteredItems.map((e) => [
      e.name || '',
      e.description || '',
      e.rate || 0,
      e.discount || 0,
    ]);

    // Convert to CSV string safely
    const csvContent =
      '\uFEFF' + // ✅ Fix Excel encoding issue
      [header, ...rows]
        .map((row) =>
          row
            .map((field) =>
              `"${String(field).replace(/"/g, '""')}"`
            )
            .join(',')
        )
        .join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    const fileName = `items_${new Date().toISOString().slice(0, 10)}.csv`;

    link.download = fileName;
    link.click();

    URL.revokeObjectURL(url);
  };

  const descPreview = (text, max = 52) => {
    if (!text) return '';
    if (text.length <= max) return text;
    return `${text.slice(0, max)}…`;
  };

  return (
    <Box sx={{ maxWidth: '100%', py: 1 }}>
      <Box sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
        <Typography variant="h5" sx={{ color: '#333', mb: 1, letterSpacing: '-0.2px' }}>
          Items
        </Typography>
        <Typography variant="body2" sx={{ color: '#666' }}>
          Manage your product and service catalog.
        </Typography>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {loadError && (
        <Alert severity="warning" sx={{ mx: { xs: 2, sm: 3 }, mb: 2 }}>
          {loadError}
        </Alert>
      )}

      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 2,
          mb: 3,
        }}
      >
        <TextField
          placeholder="Search items..."
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{
            width: { xs: '100%', sm: 300 },
            '& .MuiOutlinedInput-root': { borderRadius: 6, bgcolor: 'white' },
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#aaa', fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
        />

        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'nowrap' }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenEditor(null)}
            disableElevation
            sx={{
              bgcolor: '#1a1a1a',
              textTransform: 'none',
              borderRadius: 6,
              px: 2,
              py: 0.7,
              '&:hover': { bgcolor: '#333' },
            }}
          >
            Add New Item
          </Button>
          <Button
            variant="outlined"
            startIcon={<ExportIcon sx={{ color: '#555' }} />}
            onClick={handleExport}
            disabled={!filteredItems.length}
            sx={{
              color: '#333',
              borderColor: '#e0e0e0',
              bgcolor: '#fdfdfd',
              textTransform: 'none',
              borderRadius: 6,
              px: 2,
              '&:hover': { bgcolor: '#f5f5f5', borderColor: '#ccc' },
            }}
          >
            Export
          </Button>
          <Button
            variant="outlined"
            onClick={(e) => setAnchorEl(e.currentTarget)}
            sx={{
              minWidth: 0,
              p: '6px 12px',
              color: '#555',
              borderColor: '#e0e0e0',
              bgcolor: '#fdfdfd',
              borderRadius: 2,
              '&:hover': { bgcolor: '#f5f5f5', borderColor: '#ccc' },
            }}
          >
            <ColumnIcon sx={{ fontSize: 20 }} />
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
            <FormControlLabel
              control={<Checkbox checked={columns[key]} size="small" />}
              label={key.charAt(0).toUpperCase() + key.slice(1)}
              sx={{ m: 0 }}
            />
          </MenuItem>
        ))}
      </Menu>

      <Box sx={{ px: { xs: 2, sm: 3 }, pb: 4, position: 'relative' }}>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={28} />
          </Box>
        )}
        <Card sx={{ border: '1px solid #eaeaea', boxShadow: 'none', borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead sx={{ borderBottom: '1px solid #eaeaea' }}>
                <TableRow>
                  {columns.picture && (
                    <TableCell sx={{ color: '#666', fontWeight: 500, fontSize: '0.875rem', width: 80, pl: 3, borderBottom: 'none' }}>
                      Picture
                    </TableCell>
                  )}
                  {columns.name && (
                    <TableCell
                      onClick={() => handleSortRequest('name')}
                      sx={{ color: '#666', fontWeight: 500, fontSize: '0.875rem', cursor: 'pointer', borderBottom: 'none' }}
                    >
                      <Box sx={{ display: 'inline-flex', alignItems: 'center' }}>
                        Item Name <SortIcon sx={{ fontSize: 16, ml: 0.5, color: '#bdbdbd' }} />
                      </Box>
                    </TableCell>
                  )}
                  {columns.description && (
                    <TableCell
                      onClick={() => handleSortRequest('description')}
                      sx={{ color: '#666', fontWeight: 500, fontSize: '0.875rem', cursor: 'pointer', borderBottom: 'none' }}
                    >
                      <Box sx={{ display: 'inline-flex', alignItems: 'center' }}>
                        Description <SortIcon sx={{ fontSize: 16, ml: 0.5, color: '#bdbdbd' }} />
                      </Box>
                    </TableCell>
                  )}
                  {columns.rate && (
                    <TableCell
                      align="right"
                      onClick={() => handleSortRequest('rate')}
                      sx={{ color: '#666', fontWeight: 500, fontSize: '0.875rem', cursor: 'pointer', borderBottom: 'none' }}
                    >
                      <Box sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', width: '100%' }}>
                        Sale Rate <SortIcon sx={{ fontSize: 16, ml: 0.5, color: '#bdbdbd' }} />
                      </Box>
                    </TableCell>
                  )}
                  {columns.discount && (
                    <TableCell
                      align="right"
                      onClick={() => handleSortRequest('discount')}
                      sx={{ color: '#666', fontWeight: 500, fontSize: '0.875rem', cursor: 'pointer', borderBottom: 'none' }}
                    >
                      <Box sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', width: '100%' }}>
                        Discount % <SortIcon sx={{ fontSize: 16, ml: 0.5, color: '#bdbdbd' }} />
                      </Box>
                    </TableCell>
                  )}
                  {columns.actions && (
                    <TableCell align="center" sx={{ color: '#666', fontWeight: 500, fontSize: '0.875rem', width: 100, pr: 3, borderBottom: 'none' }}>
                      Actions
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredItems.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={8} sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
                      No items found
                    </TableCell>
                  </TableRow>
                )}
                {filteredItems.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((item) => (
                  <TableRow
                    key={item.id}
                    sx={{
                      '& td': { py: 1.5, borderTop: '1px solid #eaeaea', borderBottom: 'none' },
                      '&:hover': { bgcolor: '#fcfcfc' },
                    }}
                  >
                    {columns.picture && (
                      <TableCell sx={{ pl: 3 }}>
                        <Avatar variant="rounded" sx={{ width: 44, height: 44, bgcolor: '#e0e0e0', borderRadius: 2 }}>
                          {item.imgUrl ? (
                            <img src={item.imgUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <PhotoCamera sx={{ color: '#757575', fontSize: 20 }} />
                          )}
                        </Avatar>
                      </TableCell>
                    )}
                    {columns.name && (
                      <TableCell sx={{ fontWeight: 600, color: '#333', fontSize: '0.95rem' }}>{item.name}</TableCell>
                    )}
                    {columns.description && (
                      <TableCell sx={{ color: '#666', fontSize: '0.95rem', maxWidth: 350, pr: 4 }}>
                        <Tooltip title={item.description || ''} placement="top-start">
                          <span>{descPreview(item.description)}</span>
                        </Tooltip>
                      </TableCell>
                    )}
                    {columns.rate && (
                      <TableCell align="right" sx={{ fontWeight: 600, color: '#333', fontSize: '0.95rem' }}>
                        {formatMoney(item.rate)}
                      </TableCell>
                    )}
                    {columns.discount && (
                      <TableCell align="right" sx={{ color: '#333', fontSize: '0.95rem', fontWeight: 400 }}>
                        {item.discount.toFixed(2)}%
                      </TableCell>
                    )}
                    {columns.actions && (
                      <TableCell align="center" sx={{ pr: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5 }}>
                          <IconButton size="small" onClick={() => handleOpenEditor(item)} sx={{ color: '#888', '&:hover': { color: '#333' } }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => handleDeleteRequest(item)} sx={{ color: '#888', '&:hover': { color: '#d32f2f' } }}>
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

          {filteredItems.length > 0 && (
            <TablePagination
              component="div"
              count={filteredItems.length}
              page={page}
              onPageChange={(e, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 10, 25]}
              sx={{ borderTop: '1px solid #eaeaea', color: '#666' }}
            />
          )}
        </Card>
      </Box>

      {editorOpen && (
        <ItemMasterEditorPopup
          open={editorOpen}
          onClose={handleCloseEditor}
          editItem={editingItem}
          useLiveApi={useLiveApi}
          onSaved={(saved) => {
            if (useLiveApi) {
              refreshList();
            } else if (saved) {
              setItems((prev) => {
                const exists = prev.some((i) => i.itemID === saved.itemID);
                if (exists) return prev.map((i) => (i.itemID === saved.itemID ? saved : i));
                return [saved, ...prev];
              });
            }
          }}
        />
      )}

      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle sx={{ fontWeight: 600 }}>Confirm Deletion</DialogTitle>
        <DialogContent>
          <DialogContentText>Are you sure you want to permanently delete this item? This action cannot be undone.</DialogContentText>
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

export default ItemMasterList;
