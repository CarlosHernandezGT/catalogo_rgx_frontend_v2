import { useState } from 'react'
import { registrar, marcarOrigenPedido } from '../lib/estadisticas.js'
import { prepararPedido, buscarEnMakerWorld } from '../lib/pedido.js'
import { IcoBuscar } from './Iconos.jsx'

// "¿No encuentras lo que buscas?": buscador de MakerWorld, temas rápidos y modelos recomendados.
// Se configura en Panel > Ajustes > Vitrina de modelos.
export default function Vitrina({ vitrina }) {
  const [q, setQ] = useState('')

  function buscar(e) {
    e.preventDefault()
    const termino = q.trim()
    if (!termino) return
    registrar('externo_busqueda', 0, termino)
    window.open(buscarEnMakerWorld(termino), '_blank', 'noopener')
  }

  function cotizar(d) {
    prepararPedido({ enlace: d.enlace, descripcion: `Quiero que me impriman: ${d.titulo}` })
    marcarOrigenPedido('vitrina de modelos')
  }

  return (
    <section className="seccion" aria-labelledby="vitrina-titulo">
      <div className="vitrina">
        <div className="vitrina-cabeza">
          <p className="vitrina-etiqueta">MakerWorld · Bambu Lab</p>
          <h2 id="vitrina-titulo">{vitrina.titulo}</h2>
          {vitrina.texto && <p className="vitrina-texto">{vitrina.texto}</p>}
        </div>

        <form className="vitrina-buscador" onSubmit={buscar} role="search">
          <label className="buscador">
            <IcoBuscar />
            <span className="sr">Buscar modelos en MakerWorld</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej. dragón articulado, porta celular…" />
          </label>
          <button className="btn btn-primario">Buscar en MakerWorld</button>
        </form>

        {vitrina.temas?.length > 0 && (
          <div className="vitrina-temas">
            {vitrina.temas.map((t) => (
              <a
                key={t.nombre}
                className="chip"
                href={buscarEnMakerWorld(t.busqueda)}
                target="_blank"
                rel="noreferrer"
                onClick={() => registrar('externo_busqueda', 0, `tema: ${t.nombre}`)}
              >
                {t.nombre}
              </a>
            ))}
          </div>
        )}

        <ol className="vitrina-pasos">
          <li><b>1</b><span>Busca el modelo que te guste</span></li>
          <li><b>2</b><span>Copia el enlace de la página del modelo</span></li>
          <li>
            <b>3</b>
            <span>
              <a href="#/pedido" onClick={() => marcarOrigenPedido('vitrina de modelos')}>Pégalo en un pedido personalizado</a> y te cotizamos
            </span>
          </li>
        </ol>

        {vitrina.destacados?.length > 0 && (
          <>
            <h3 className="vitrina-subtitulo">Recomendados para imprimir</h3>
            <div className="vitrina-modelos">
              {vitrina.destacados.map((d) => (
                <article key={d.enlace} className="modelo">
                  <div className="modelo-foto">
                    {d.foto ? <img src={d.foto} alt={d.titulo} loading="lazy" width="400" height="400" /> : <span>3D</span>}
                  </div>
                  <div className="modelo-info">
                    <h4>{d.titulo}</h4>
                    {d.nota && <p>{d.nota}</p>}
                    <div className="modelo-acciones">
                      <a className="btn btn-primario" href="#/pedido" onClick={() => cotizar(d)}>Cotizar</a>
                      <a
                        className="btn btn-contorno"
                        href={d.enlace}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => registrar('externo_clic', 0, d.titulo)}
                      >
                        Ver modelo ↗
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
