import type { ComponentProps } from 'react';
import { Link, type LinkProps } from 'react-router';

type Variant = 'primary' | 'secondary' | 'danger';

const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50';
const VARIANTS: Record<Variant, string> = {
  primary:
    'brand-gradient text-white shadow-md shadow-brand-blue/25 hover:brightness-110 active:brightness-95',
  secondary:
    'border border-slate-200 bg-white text-brand-ink shadow-sm hover:border-brand-sky hover:text-brand-blue',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

const buttonClass = (variant: Variant = 'primary', extra = ''): string =>
  `${BASE} ${VARIANTS[variant]} ${extra}`.trim();

interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant;
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant;
}

export function ButtonLink({ variant = 'primary', className = '', ...props }: ButtonLinkProps) {
  return (
    <Link
      className={buttonClass(variant, typeof className === 'string' ? className : '')}
      {...props}
    />
  );
}
