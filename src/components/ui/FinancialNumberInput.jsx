import React from 'react';

export default function FinancialNumberInput(props) {
  const { style, ...rest } = props;

  const handleKeyDown = (e) => {
    const minVal = rest.min !== undefined ? Number(rest.min) : 0;
    if ((minVal >= 0 && e.key === '-') || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
    }
    if (props.onKeyDown) {
      props.onKeyDown(e);
    }
  };

  const mergedStyle = {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    ...style
  };

  return (
    <input
      type="number"
      min={rest.min !== undefined ? rest.min : "0"}
      max={rest.max !== undefined ? rest.max : "9999999"}
      style={mergedStyle}
      {...rest}
      onKeyDown={handleKeyDown}
    />
  );
}
