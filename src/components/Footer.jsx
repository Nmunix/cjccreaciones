import { Lock } from 'lucide-react';
import { Link } from 'react-router';
import { STORE_CONFIG } from '../config/store.js';

export default function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-gray-400 sm:flex-row sm:px-6 lg:px-8">
        <p>
          © {new Date().getFullYear()} {STORE_CONFIG.name}
        </p>

        <div className="flex items-center gap-4">
          <span>Pedidos directos vía WhatsApp</span>
          <span aria-hidden="true" className="text-gray-200">
            ·
          </span>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 text-gray-400 transition-colors hover:text-[#111827]"
          >
            <Lock className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
