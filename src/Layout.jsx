import React from 'react';

export default function Layout({ children }) {
  return (
    <>
      <style>
        {`@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;800&display=swap');`}
      </style>
      {children}
    </>
  );
}
