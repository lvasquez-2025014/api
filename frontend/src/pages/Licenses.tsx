import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Copy, Download, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { fetchSellerData, postSellerData, deleteSellerData } from '@/api';

interface License {
  id: string;
  key: string;
  status: 'Used' | 'Not Used';
  subLevel: number;
  expiresAt: string;
}

export default function Licenses() {
  const [licenses, setLicenses] = useState<License[]>([]);
  const [count, setCount] = useState(10);
  const [duration, setDuration] = useState(30);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [search, setSearch] = useState('');

  const ownerId = localStorage.getItem('seller_owner_id') || 'testowner';
  const secret = localStorage.getItem('seller_secret') || 'testsecret';

  const loadLicenses = async () => {
    setLoading(true);
    try {
      const data = await fetchSellerData('licenses', ownerId, secret);
      const list = Array.isArray(data) ? data : (data.licenses || []);
      setLicenses(list.map((lic: any) => ({
        id: lic.id || lic._id || lic.key,
        key: lic.key,
        status: lic.status,
        subLevel: lic.subLevel,
        expiresAt: lic.expiresAt ? new Date(lic.expiresAt).toLocaleDateString() : '-',
      })));
    } catch (error) {
      console.error('Error fetching licenses:', error);
      toast.error('Error al cargar las licencias.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLicenses();
  }, []);

  const handleGenerateLicenses = async () => {
    if (generating) return;
    const safeCount = Number.isFinite(count) ? count : 0;
    const safeDuration = Number.isFinite(duration) ? duration : 0;
    if (safeCount < 1 || safeDuration < 1) {
      toast.error('La cantidad y duración deben ser al menos 1.');
      return;
    }
    setGenerating(true);
    try {
      const data = await postSellerData('licenses/generate', { count: safeCount, durationDays: safeDuration, subLevel: 1 }, ownerId, secret);
      toast.success(`${(data.licenses || []).length} licencias generadas exitosamente.`);
      await loadLicenses();
    } catch (error) {
      console.error('Error generating licenses:', error);
      toast.error('Error al generar licencias.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast.success('Licencia copiada al portapapeles');
  };

  const handleDeleteLicense = async (license: License) => {
    if (deletingId) return;
    const targetId = license.id || license.key;
    if (!targetId) return;
    setDeletingId(targetId);
    try {
      await deleteSellerData(`licenses/${encodeURIComponent(targetId)}`, ownerId, secret);
      setLicenses((prev) => prev.filter((l) => l.id !== license.id && l.key !== license.key));
      toast.success('Licencia eliminada');
    } catch (error) {
      console.error('Error deleting license:', error);
      toast.error('Error al eliminar la licencia.');
      await loadLicenses();
    } finally {
      setDeletingId(null);
    }
  };

  const handleBulkDelete = async (mode: 'used' | 'all') => {
    if (bulkDeleting || licenses.length === 0) return;
    setBulkDeleting(true);
    try {
      const data = await postSellerData('licenses/bulk-delete', { mode }, ownerId, secret);
      toast.success(`${data.deletedCount ?? 0} licencias eliminadas`);
      await loadLicenses();
    } catch (error) {
      console.error('Error bulk deleting licenses:', error);
      toast.error('Error al eliminar licencias.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleExportLicenses = () => {
    if (licenses.length === 0) {
      toast.error('No hay licencias para exportar.');
      return;
    }
    const content = licenses.map((l) => `${l.key} | ${l.status} | Lvl ${l.subLevel} | ${l.expiresAt}`).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'licenses.txt';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Licencias exportadas');
  };

  const filteredLicenses = search.trim()
    ? licenses.filter((l) => l.key.toLowerCase().includes(search.trim().toLowerCase()))
    : licenses;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold">Gestión de Licencias</h2>
            <p className="text-muted-foreground mt-2">Genera y administra claves de licencia</p>
          </div>
        </div>

        {/* Generate Section */}
        <Card className="p-8 border-border bg-gradient-to-br from-card to-card/50">
          <h3 className="text-xl font-bold mb-6">Generar Nuevas Licencias</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Cantidad</label>
              <Input
                type="number"
                value={Number.isFinite(count) ? count : ''}
                onChange={(e) => setCount(e.target.value === '' ? 1 : parseInt(e.target.value, 10) || 1)}
                min="1"
                max="1000"
                className="bg-input border-border"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Duración (días)</label>
              <Input
                type="number"
                value={Number.isFinite(duration) ? duration : ''}
                onChange={(e) => setDuration(e.target.value === '' ? 1 : parseInt(e.target.value, 10) || 1)}
                min="1"
                max="3650"
                className="bg-input border-border"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleGenerateLicenses}
                disabled={generating}
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground gap-2"
              >
                <Plus size={18} />
                {generating ? 'Generando...' : 'Generar'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Licenses Table */}
        <Card className="p-6 border-border overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h3 className="text-lg font-bold">Licencias Activas ({filteredLicenses.length})</h3>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Buscar clave..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-48 bg-input border-border"
              />
              <Button variant="outline" size="sm" onClick={() => handleBulkDelete('used')} disabled={bulkDeleting}>
                Borrar Usadas
              </Button>
              <Button variant="destructive" size="sm" onClick={() => handleBulkDelete('all')} disabled={bulkDeleting}>
                Borrar Todas
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportLicenses} className="gap-2">
                <Download size={16} />
                Exportar
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead>Clave de Licencia</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Nivel</TableHead>
                  <TableHead>Expira</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      Cargando licencias...
                    </TableCell>
                  </TableRow>
                ) : filteredLicenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No hay licencias disponibles.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLicenses.map((license) => (
                    <TableRow key={license.id} className="border-border hover:bg-card/50">
                      <TableCell className="font-mono text-sm">{license.key}</TableCell>
                      <TableCell>
                        <Badge
                          variant={license.status === 'Used' ? 'default' : 'outline'}
                          className={
                            license.status === 'Used'
                              ? 'bg-accent text-accent-foreground'
                              : 'border-secondary text-secondary'
                          }
                        >
                          {license.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{license.subLevel}</TableCell>
                      <TableCell>{license.expiresAt}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyKey(license.key)}
                            className="gap-2"
                          >
                            <Copy size={16} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deletingId === license.id}
                            onClick={() => handleDeleteLicense(license)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
