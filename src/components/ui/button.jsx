import React, { cloneElement, isValidElement } from 'react';
import { cn } from '../../lib/utils';
export function Button({asChild=false, variant='default', size='default', className, children, ...props}) {
  const classes = cn('ui-button', `ui-button-${variant}`, `ui-button-${size}`, className);
  if (asChild && isValidElement(children)) return cloneElement(children, { ...props, className: cn(classes, children.props.className) });
  return <button className={classes} {...props}>{children}</button>;
}
