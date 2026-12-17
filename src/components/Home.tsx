import DataDescent from './DataDescent';
import ExamplePrimer from './ExamplePrimer';
import Hero from './Hero';
import WhatItDoes from './WhatItDoes';

export default function Home() {
  return (
    <main className="home-main" id="main-content" tabIndex={-1}>
      <Hero />
      <WhatItDoes />
      <ExamplePrimer />
      <DataDescent />
    </main>
  );
}
