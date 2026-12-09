'use client';

import React from 'react';

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?: string;
  error?: string;
  hint?: string;
  prefix?: React.ReactNode;
}

export default function Input({ label, error, hint, prefix, className = '', ...props }: InputProps) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}<span className="text-red-500 ml-1">*</span>
        </label>
      )}
      <div className="relative">
        {prefix && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {prefix}
          </div>
        )}
        <input
          className={`w-full px-3 py-2 text-sm border rounded-lg bg-white transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 ${error ? 'border-red-400 focus:border-red-500' : 'border-gray-300 focus:border-rose-400'} ${prefix ? 'pl-9' : ''}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
