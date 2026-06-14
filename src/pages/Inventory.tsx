import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Truck, Search, X, PackagePlus, Pencil } from 'lucide-react'; // 👈 Importamos Pencil
import { ToastContainer, useToast } from '../components/ui/Toast';

// Interfaces para el tipado de los datos reales de SQL Server
interface Insumo {
  id_insumos: number;
  nombre: string;
  cantidad: number;
  id_proveedor: number;
  proveedor_nombre?: string; 
}

interface Proveedor {
  id_proveedor: number;
  nombre: string;
}

export const Inventory = () => {
  const { toasts, show: showToast, remove: removeToast } = useToast();

  // Estados para almacenar los datos de la API
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  
  // Estados de control de la UI
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false); // 👈 Nuevo modal de edición
  const [loading, setLoading] = useState(true);

  // Estados para capturar los datos del formulario de reabastecimiento
  const [selectedProveedor, setSelectedProveedor] = useState('');
  const [selectedInsumo, setSelectedInsumo] = useState('');
  const [cantidadSugerida, setCantidadSugerida] = useState('');

  // 👈 NUEVOS ESTADOS PARA EDICIÓN DIRECTA
  const [editingInsumoId, setEditingInsumoId] = useState<number | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editCantidad, setEditCantidad] = useState('');
  const [editProveedorId, setEditProveedorId] = useState('');

  // Cargar datos reales automáticamente al abrir la pantalla
  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      
      const [resInsumos, resProveedores] = await Promise.all([
        fetch('http://localhost:8000/insumos/').catch(() => null),
        fetch('http://localhost:8000/proveedores/').catch(() => null)
      ]);

      let dataProveedores: Proveedor[] = [];
      if (resProveedores && resProveedores.ok) {
        dataProveedores = await resProveedores.json();
        setProveedores(dataProveedores);
      }

      if (resInsumos && resInsumos.ok) {
        const dataInsumos = await resInsumos.json();
        const insumosMapeados = dataInsumos.map((ins: any) => {
          const prov = dataProveedores.find((p) => p.id_proveedor === ins.id_proveedor);
          return { ...ins, proveedor_nombre: prov ? prov.nombre : 'Desconocido' };
        });
        setInsumos(insumosMapeados);
      }
    } catch (error) {
      console.error("Error al cargar datos:", error);
    } finally {
      setLoading(false);
    }
  };

  // Función para activar el modo edición al dar click en el lápiz
  const handleOpenEditModal = (insumo: Insumo) => {
    setEditingInsumoId(insumo.id_insumos);
    setEditNombre(insumo.nombre);
    setEditCantidad(insumo.cantidad.toString());
    setEditProveedorId(insumo.id_proveedor.toString());
    setIsEditModalOpen(true);
  };

  // Funcionalidad para guardar cambios en el backend mediante PUT
  const handleGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInsumoId || !editNombre || !editCantidad || !editProveedorId) return;

    try {
      const payload = {
        nombre: editNombre,
        cantidad: parseFloat(editCantidad),
        id_proveedor: parseInt(editProveedorId)
      };

      const res = await fetch(`http://localhost:8000/insumos/${editingInsumoId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Error al editar el insumo");

      showToast("Insumo modificado con éxito.");
      setIsEditModalOpen(false);
      setEditingInsumoId(null);
      cargarDatos(); // Recargar la tabla
    } catch (error) {
      console.error("Error:", error);
      showToast("Hubo un error al guardar los cambios.", "error");
    }
  };

  const handleSolicitar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInsumo || !cantidadSugerida) return;

    try {
      const insumoActual = insumos.find(i => i.id_insumos === parseInt(selectedInsumo));
      if (!insumoActual) return;

      const nuevaCantidad = parseFloat(insumoActual.cantidad.toString()) + parseFloat(cantidadSugerida);

      const payload = {
        nombre: insumoActual.nombre,
        text: undefined,
        cantidad: nuevaCantidad,
        id_proveedor: parseInt(selectedProveedor || insumoActual.id_proveedor.toString())
      };

      const res = await fetch(`http://localhost:8000/insumos/${selectedInsumo}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Error al actualizar el insumo");

      showToast("Inventario de insumos actualizado exitosamente.");
      setIsModalOpen(false);
      setSelectedProveedor('');
      setSelectedInsumo('');
      setCantidadSugerida('');
      cargarDatos();
    } catch (error) {
      console.error("Error:", error);
      showToast("Hubo un error al procesar la solicitud.", "error");
    }
  };

  const filteredInsumos = insumos.filter(i => 
    i.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const insumosDelProveedor = selectedProveedor 
    ? insumos.filter(i => i.id_proveedor === parseInt(selectedProveedor))
    : insumos;

  return (
    <div className="p-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <div className="flex justify-between mb-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
          <input
            placeholder="Buscar insumo..."
            className="pl-10 p-2 border dark:border-dark-border dark:bg-dark-card dark:text-bakery-wheat dark:placeholder-dark-muted rounded-xl w-64 shadow-sm focus:ring-2 focus:ring-bakery-gold/20 outline-none"
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-bakery-brown text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-opacity-90 transition-all shadow-md"
        >
          <PackagePlus size={18} /> Solicitar Insumos
        </button>
      </div>

      {loading ? (
        <div className="text-center text-stone-500 dark:text-dark-muted py-10 font-medium">Cargando inventario...</div>
      ) : (
        <div className="bg-white dark:bg-dark-card rounded-2xl border border-stone-100 dark:border-dark-border shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-stone-50 dark:bg-dark-surface text-stone-600 dark:text-dark-muted text-sm">
              <tr>
                <th className="p-4 font-semibold">ID</th>
                <th className="p-4 font-semibold">Insumo</th>
                <th className="p-4 font-semibold">Cantidad Disponible</th>
                <th className="p-4 font-semibold">Proveedor</th>
                <th className="p-4 font-semibold text-center">Acciones</th> {/* 👈 Nueva cabecera */}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-dark-border">
              {filteredInsumos.map((ins) => (
                <tr key={ins.id_insumos} className="hover:bg-stone-50/50 dark:hover:bg-dark-surface/50 transition-colors">
                  <td className="p-4 text-stone-500 dark:text-dark-muted">#{ins.id_insumos}</td>
                  <td className="p-4 font-medium text-stone-800 dark:text-bakery-wheat">{ins.nombre}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${ins.cantidad < 10 ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
                      {ins.cantidad} unid.
                    </span>
                  </td>
                  <td className="p-4 text-stone-600 dark:text-dark-muted">
                    <div className="flex items-center gap-2">
                      <Truck size={16} className="text-stone-400" />
                      {ins.proveedor_nombre}
                    </div>
                  </td>
                  {/* 👈 BOTÓN DE ACCIÓN EDITAR */}
                  <td className="p-4 text-center">
                    <button
                      onClick={() => handleOpenEditModal(ins)}
                      className="p-2 text-stone-500 dark:text-dark-muted hover:text-bakery-gold dark:hover:text-bakery-gold bg-stone-50 dark:bg-dark-surface hover:bg-stone-100 rounded-lg transition-colors inline-flex items-center"
                      title="Editar Insumo"
                    >
                      <Pencil size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredInsumos.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-stone-500 dark:text-dark-muted">
                    No se encontraron insumos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL 1: SOLICITAR INSUMOS (REABASTECIMIENTO) */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-dark-card p-6 rounded-3xl w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-stone-800 dark:text-bakery-wheat flex items-center gap-2">
                  <PackagePlus className="text-bakery-gold" /> Solicitar Insumos
                </h2>
                <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-stone-600 dark:hover:text-bakery-wheat">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSolicitar} className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-stone-700 dark:text-dark-muted mb-1">1. Seleccionar Proveedor</label>
                  <select
                    value={selectedProveedor}
                    onChange={(e) => { setSelectedProveedor(e.target.value); setSelectedInsumo(''); }}
                    className="w-full px-4 py-3 border border-stone-200 dark:border-dark-border rounded-xl focus:ring-2 focus:ring-bakery-gold/20 outline-none text-stone-700 dark:text-bakery-wheat bg-stone-50 dark:bg-dark-surface"
                    required
                  >
                    <option value="">Elige un proveedor...</option>
                    {proveedores.map(p => (
                      <option key={p.id_proveedor} value={p.id_proveedor}>{p.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-stone-700 dark:text-dark-muted mb-1">2. Producto / Insumo</label>
                  <select
                    value={selectedInsumo}
                    onChange={(e) => setSelectedInsumo(e.target.value)}
                    className="w-full px-4 py-3 border border-stone-200 dark:border-dark-border rounded-xl focus:ring-2 focus:ring-bakery-gold/20 outline-none text-stone-700 dark:text-bakery-wheat bg-stone-50 dark:bg-dark-surface disabled:bg-stone-100 dark:disabled:bg-dark-border disabled:text-stone-400 disabled:cursor-not-allowed"
                    required
                    disabled={!selectedProveedor}
                  >
                    <option value="">
                      {selectedProveedor ? "Elige el insumo a pedir..." : "Primero elija un proveedor arriba"}
                    </option>
                    {insumosDelProveedor.map(ins => (
                      <option key={ins.id_insumos} value={ins.id_insumos}>
                        {ins.nombre} (Stock actual: {ins.cantidad})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-stone-700 dark:text-dark-muted mb-1">3. Cantidad a Añadir</label>
                  <input
                    type="number"
                    step="0.01"
                    value={cantidadSugerida}
                    onChange={(e) => setCantidadSugerida(e.target.value)}
                    className="w-full px-4 py-3 border border-stone-200 dark:border-dark-border rounded-xl focus:ring-2 focus:ring-bakery-gold/20 outline-none text-stone-700 dark:text-bakery-wheat bg-stone-50 dark:bg-dark-surface disabled:bg-stone-100 dark:disabled:bg-dark-border disabled:cursor-not-allowed"
                    placeholder="Ej. 50"
                    required
                    disabled={!selectedInsumo}
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-3 border border-stone-200 dark:border-dark-border text-stone-600 dark:text-dark-muted font-bold rounded-xl hover:bg-stone-50 dark:hover:bg-dark-surface transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-bakery-gold text-white font-bold rounded-xl hover:bg-bakery-gold/90 shadow-lg shadow-bakery-gold/20 transition-all"
                  >
                    Enviar Solicitud
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 👈 MODAL 2: EDITAR INSUMO EXISTENTE (NUEVO) */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-dark-card p-6 rounded-3xl w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-stone-800 dark:text-bakery-wheat flex items-center gap-2">
                  <Pencil className="text-bakery-gold" size={20} /> Editar Insumo #{editingInsumoId}
                </h2>
                <button onClick={() => setIsEditModalOpen(false)} className="text-stone-400 hover:text-stone-600 dark:hover:text-bakery-wheat">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleGuardarEdicion} className="space-y-5">
                {/* Nombre del insumo */}
                <div>
                  <label className="block text-sm font-bold text-stone-700 dark:text-dark-muted mb-1">Nombre del Insumo</label>
                  <input
                    type="text"
                    value={editNombre}
                    onChange={(e) => setEditNombre(e.target.value)}
                    className="w-full px-4 py-3 border border-stone-200 dark:border-dark-border rounded-xl focus:ring-2 focus:ring-bakery-gold/20 outline-none text-stone-700 dark:text-bakery-wheat bg-stone-50 dark:bg-dark-surface"
                    required
                  />
                </div>

                {/* Cantidad / Stock directo */}
                <div>
                  <label className="block text-sm font-bold text-stone-700 dark:text-dark-muted mb-1">Stock Físico Real</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editCantidad}
                    onChange={(e) => setEditCantidad(e.target.value)}
                    className="w-full px-4 py-3 border border-stone-200 dark:border-dark-border rounded-xl focus:ring-2 focus:ring-bakery-gold/20 outline-none text-stone-700 dark:text-bakery-wheat bg-stone-50 dark:bg-dark-surface"
                    required
                  />
                </div>

                {/* Cambiar Proveedor */}
                <div>
                  <label className="block text-sm font-bold text-stone-700 dark:text-dark-muted mb-1">Proveedor Asignado</label>
                  <select
                    value={editProveedorId}
                    onChange={(e) => setEditProveedorId(e.target.value)}
                    className="w-full px-4 py-3 border border-stone-200 dark:border-dark-border rounded-xl focus:ring-2 focus:ring-bakery-gold/20 outline-none text-stone-700 dark:text-bakery-wheat bg-stone-50 dark:bg-dark-surface"
                    required
                  >
                    {proveedores.map(p => (
                      <option key={p.id_proveedor} value={p.id_proveedor}>{p.nombre}</option>
                    ))}
                  </select>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="flex-1 px-4 py-3 border border-stone-200 dark:border-dark-border text-stone-600 dark:text-dark-muted font-bold rounded-xl hover:bg-stone-50 dark:hover:bg-dark-surface transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-bakery-brown text-white font-bold rounded-xl hover:bg-opacity-90 shadow-lg shadow-bakery-brown/20 transition-all"
                  >
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};