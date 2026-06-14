import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion'; // 👈 Nota: Asegúrate si usas 'framer-motion' o 'motion/react'
import { Plus, Settings, Search, X, Calendar, Trash2 } from 'lucide-react';
import { ToastContainer, useToast } from '../components/ui/Toast';
import { ConfirmModal } from '../components/ui/ConfirmModal';

// 1. Definimos la estructura exacta de tu Producto para TypeScript
export interface Producto {
  id_producto: number;
  nombre: string;
  precio_unit: number;
  stock: number;
  imagen_url: string | null;
  fecha_vencimiento: string | null;
  id_tamano?: number;
}

export const Products = () => {
  const { toasts, show: showToast, remove: removeToast } = useToast();
  const [confirmData, setConfirmData] = useState<{ id: number; nombre: string } | null>(null);

  // 2. Agregamos los tipos genéricos correspondientes a los React States
  const [productos, setProductos] = useState<Producto[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Producto | null>(null);

  // Estado para guardar la imagen convertida desde la computadora
  const [imagePayload, setImagePayload] = useState('');

  const fetchProductos = async () => {
    try {
      const res = await fetch('http://localhost:8000/productos/');
      if (!res.ok) throw new Error('Error al cargar datos');
      const data = await res.json();
      setProductos(data);
    } catch (error) { 
      console.error("Error al cargar:", error); 
    }
  };

  useEffect(() => { 
    fetchProductos(); 
  }, []);

  // 3. Tipamos correctamente el evento del input File
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePayload(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // 4. Tipamos el evento de envío del formulario
  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    // Construimos el objeto a enviar con los tipos casteados correctamente
    const payload = {
      nombre: data.nombre as string,
      precio_unit: parseInt(String(data.precio_unit), 10),
      stock: parseInt(String(data.stock), 10),
      imagen_url: imagePayload || (editingProduct?.imagen_url || ''),
      fecha_vencimiento: data.fecha_vencimiento ? String(data.fecha_vencimiento) : null, 
      id_tamano: 1 
    };

    const url = editingProduct 
      ? `http://localhost:8000/productos/${editingProduct.id_producto}` 
      : 'http://localhost:8000/productos/';
    
    try {
      const res = await fetch(url, {
        method: editingProduct ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Error al guardar el producto");

      setIsModalOpen(false);
      setEditingProduct(null);
      setImagePayload('');
      fetchProductos();
      showToast(editingProduct ? "Producto actualizado con éxito." : "Producto agregado con éxito.");
    } catch (error) {
      console.error("Error al guardar:", error);
      showToast("Hubo un problema al guardar el producto.", "error");
    }
  };

  const handleDelete = (id_producto: number, nombre: string) => {
    setConfirmData({ id: id_producto, nombre });
  };

  const confirmarEliminar = async () => {
    if (!confirmData) return;
    setConfirmData(null);
    try {
      const res = await fetch(`http://localhost:8000/productos/${confirmData.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Error al eliminar el producto");
      }
      showToast("Producto eliminado exitosamente.");
      fetchProductos();
    } catch (error: any) {
      console.error("Error al eliminar:", error);
      showToast(error.message, "error");
    }
  };

  const openModal = (product: Producto | null = null) => {
    setEditingProduct(product);
    setImagePayload(''); 
    setIsModalOpen(true);
  };

  const filteredProducts = productos.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <ConfirmModal
        open={!!confirmData}
        title="Eliminar Producto"
        message={confirmData ? `¿Estás seguro de que deseas eliminar el producto "${confirmData.nombre}"? Esta acción no se puede deshacer.` : ''}
        confirmLabel="Sí, eliminar"
        onConfirm={confirmarEliminar}
        onCancel={() => setConfirmData(null)}
      />
      
      <div className="flex justify-between mb-8">
        <div className="relative w-64">
          <input
            placeholder="Buscar producto..."
            className="p-2 pl-4 border dark:border-dark-border dark:bg-dark-card dark:text-bakery-wheat dark:placeholder-dark-muted rounded-xl w-full shadow-sm"
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button
          onClick={() => openModal(null)}
          className="bg-bakery-brown text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-opacity-90 transition-all font-bold"
        >
          <Plus size={18} /> Nuevo Producto
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredProducts.map((p) => (
          <div key={p.id_producto} className="bg-white dark:bg-dark-card p-4 rounded-2xl border border-stone-100 dark:border-dark-border shadow-sm hover:shadow-md transition-all flex flex-col">
            <img
              src={p.imagen_url || 'https://via.placeholder.com/150'}
              alt={p.nombre}
              className="h-32 w-full object-cover rounded-lg mb-3 bg-stone-100 dark:bg-dark-surface"
            />
            <h3 className="font-bold text-lg text-stone-800 dark:text-bakery-wheat">{p.nombre}</h3>
            <p className="text-sm text-stone-500 dark:text-dark-muted mb-1">Stock: {p.stock} | Precio: C${p.precio_unit}</p>
            
            {p.fecha_vencimiento && (
              <p className="text-xs text-rose-600 font-medium mb-3 flex items-center gap-1">
                <Calendar size={12} /> Vence: {new Date(p.fecha_vencimiento).toLocaleDateString()}
              </p>
            )}

            <div className="flex items-center gap-4 mt-auto pt-2">
              <button
                onClick={() => openModal(p)}
                className="text-bakery-gold flex items-center gap-1 hover:underline font-medium text-sm"
              >
                <Settings size={16} /> Editar
              </button>
              <button
                onClick={() => handleDelete(p.id_producto, p.nombre)}
                className="text-rose-500 flex items-center gap-1 hover:underline font-medium text-sm"
              >
                <Trash2 size={16} /> Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-dark-card p-6 rounded-2xl w-full max-w-sm shadow-2xl"
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-stone-800 dark:text-bakery-wheat">
                  {editingProduct ? 'Editar Producto' : 'Agregar Producto'}
                </h2>
                <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-stone-600 dark:hover:text-bakery-wheat">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 dark:text-dark-muted mb-1">Nombre</label>
                  <input name="nombre" defaultValue={editingProduct?.nombre} placeholder="Ej: Pan de Queso" className="w-full border dark:border-dark-border dark:bg-dark-surface dark:text-bakery-wheat p-3 rounded-xl focus:ring-2 focus:ring-bakery-gold/50 outline-none" required />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-500 dark:text-dark-muted mb-1">Precio</label>
                    <input name="precio_unit" type="number" step="1" defaultValue={editingProduct?.precio_unit} placeholder="0" className="w-full border dark:border-dark-border dark:bg-dark-surface dark:text-bakery-wheat p-3 rounded-xl focus:ring-2 focus:ring-bakery-gold/50 outline-none" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 dark:text-dark-muted mb-1">Stock Inicial</label>
                    <input name="stock" type="number" step="1" defaultValue={editingProduct?.stock} placeholder="0" className="w-full border dark:border-dark-border dark:bg-dark-surface dark:text-bakery-wheat p-3 rounded-xl focus:ring-2 focus:ring-bakery-gold/50 outline-none" required />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-500 dark:text-dark-muted mb-1">Fecha de Vencimiento</label>
                  <input
                    name="fecha_vencimiento"
                    type="date"
                    defaultValue={editingProduct?.fecha_vencimiento ? editingProduct.fecha_vencimiento.split('T')[0] : ''}
                    className="w-full border dark:border-dark-border dark:bg-dark-surface dark:text-bakery-wheat p-3 rounded-xl focus:ring-2 focus:ring-bakery-gold/50 outline-none text-stone-700 dark:text-bakery-wheat"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-500 dark:text-dark-muted mb-1">Imagen del producto</label>
                  <div className="border border-dashed border-stone-300 dark:border-dark-border p-4 rounded-xl text-center hover:bg-stone-50 dark:hover:bg-dark-surface transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="w-full text-sm text-stone-500 dark:text-dark-muted file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-bakery-gold/10 file:text-bakery-brown hover:file:bg-bakery-gold/20"
                    />
                  </div>
                  {(imagePayload || editingProduct?.imagen_url) && (
                    <div className="mt-3">
                      <img
                        src={imagePayload || editingProduct?.imagen_url || undefined}
                        alt="Vista previa"
                        className="h-24 w-full object-cover rounded-lg border border-stone-200 dark:border-dark-border"
                      />
                    </div>
                  )}
                </div>

                <div className="flex gap-3 mt-6">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 border dark:border-dark-border p-3 rounded-xl text-stone-600 dark:text-dark-muted font-bold hover:bg-stone-50 dark:hover:bg-dark-surface transition-colors">
                    Cancelar
                  </button>
                  <button type="submit" className="flex-1 bg-bakery-brown text-white p-3 rounded-xl font-bold hover:bg-opacity-90 shadow-lg shadow-bakery-brown/20 transition-all">
                    Guardar
                  </button>
                </div>
              </form>
            </motion.div> {/* Cambiado a div o removido el tag extra si lo hubiera */}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};