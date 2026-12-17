import { STORE_CONFIG } from '../config/store.js';

export default function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-gray-400 sm:flex-row sm:px-6 lg:px-8">
        <p>
          © {new Date().getFullYear()} {STORE_CONFIG.name}
        </p>

        <span>Pedidos directos vía WhatsApp</span>
      </div>
    </footer>
  );
}
