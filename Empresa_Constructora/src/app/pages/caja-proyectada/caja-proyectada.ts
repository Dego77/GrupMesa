import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api';

interface ProyeccionMes {
  mes_nombre: string;
  fecha_proyeccion: string;
  ingresos_proyectados: number;
  egresos_proyectados: number;
  saldo_proyectado: number;
}

interface FlujoCajaData {
  total_ingresos_acumulados: number;
  total_egresos_acumulados: number;
  saldo_inicial_caja: number;
  total_cobros_pendientes_6m: number;
  total_egresos_recurrentes_6m: number;
  saldo_final_proyectado_6m: number;
  deficit_detectado: boolean;
  mes_deficit_critico?: string;
  monto_deficit_critico?: number;
  proyeccion: ProyeccionMes[];
}

@Component({
  selector: 'app-caja-proyectada',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './caja-proyectada.html',
  styleUrl: './caja-proyectada.scss'
})
export class CajaProyectadaComponent implements OnInit {
  loading = true;
  error = false;
  cajaData?: FlujoCajaData;

  // Parámetros de la gráfica SVG
  svgWidth = 700;
  svgHeight = 280;
  paddingLeft = 65;
  paddingRight = 25;
  paddingTop = 30;
  paddingBottom = 40;

  chartPoints: { x: number; y: number; val: number; label: string }[] = [];
  pathD = '';
  zeroLineY = 0;
  yTicks: { y: number; label: string }[] = [];

  constructor(
    private apiService: ApiService,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    this.loading = true;
    this.error = false;
    this.apiService.obtenerFlujoCajaProyectado().subscribe({
      next: (res: FlujoCajaData) => {
        this.cajaData = res;
        this.generarGrafico();
        this.loading = false;
        this.cd.detectChanges(); // Trigger change detection in zoneless mode!
      },
      error: (err) => {
        console.error('Error cargando proyección de flujo de caja:', err);
        this.loading = false;
        this.error = true;
        this.cd.detectChanges();
      }
    });
  }

  generarGrafico() {
    if (!this.cajaData || !this.cajaData.proyeccion || this.cajaData.proyeccion.length === 0) {
      return;
    }

    const proy = this.cajaData.proyeccion;
    
    // El punto de partida (Mes 0) es el saldo inicial de caja
    const todosLosValores = [
      this.cajaData.saldo_inicial_caja,
      ...proy.map(p => p.saldo_proyectado)
    ];

    const minVal = Math.min(0, ...todosLosValores) * 1.15;
    const maxVal = Math.max(10000, ...todosLosValores) * 1.15;
    const range = maxVal - minVal;

    const usableWidth = this.svgWidth - this.paddingLeft - this.paddingRight;
    const usableHeight = this.svgHeight - this.paddingTop - this.paddingBottom;

    const totalPoints = proy.length + 1; // Mes 0 + 6 meses
    const dx = usableWidth / (totalPoints - 1);

    this.chartPoints = [];

    // Mes 0 (Actual)
    const y0 = this.paddingTop + usableHeight - ((this.cajaData.saldo_inicial_caja - minVal) / range) * usableHeight;
    this.chartPoints.push({
      x: this.paddingLeft,
      y: y0,
      val: this.cajaData.saldo_inicial_caja,
      label: 'Inicio'
    });

    // Meses 1 a 6
    proy.forEach((p, idx) => {
      const x = this.paddingLeft + (idx + 1) * dx;
      const y = this.paddingTop + usableHeight - ((p.saldo_proyectado - minVal) / range) * usableHeight;
      
      // Obtener abreviatura de mes
      const abrev = p.mes_nombre.split(' ')[0].substring(0, 3);
      
      this.chartPoints.push({
        x: x,
        y: y,
        val: p.saldo_proyectado,
        label: abrev
      });
    });

    // Construir Path D para la línea SVG
    this.pathD = this.chartPoints.map((p, idx) => {
      return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }).join(' ');

    // Calcular posición de la línea de cero (0 Bs)
    this.zeroLineY = this.paddingTop + usableHeight - ((0 - minVal) / range) * usableHeight;

    // Generar divisiones del eje Y (Ticks)
    this.yTicks = [];
    const ticksCount = 5;
    for (let i = 0; i <= ticksCount; i++) {
      const val = minVal + (range / ticksCount) * i;
      const y = this.paddingTop + usableHeight - ((val - minVal) / range) * usableHeight;
      this.yTicks.push({
        y: y,
        label: `${(val / 1000).toFixed(0)}k`
      });
    }
  }
}
