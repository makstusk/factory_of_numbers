export interface GridOptions {
  cellSize: number;
  lineColor?: string;
  borderColor?: string;
  backgroundColor?: string;
}

export class Grid {
  private cellSize: number;
  private lineColor: string;
  private borderColor: string;
  private backgroundColor: string;

  constructor(options: GridOptions) {
    this.cellSize = options.cellSize;
    this.lineColor = options.lineColor ?? 'rgba(210, 225, 255, 0.12)';
    this.borderColor = options.borderColor ?? 'rgba(210, 225, 255, 0.28)';
    this.backgroundColor = options.backgroundColor ?? '#151b24';
  }

  draw(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number
  ): void {
    ctx.save();

    // Фон игрового поля
    ctx.fillStyle = this.backgroundColor;
    ctx.fillRect(x, y, width, height);

    // Вертикальные линии
    ctx.strokeStyle = this.lineColor;
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let currentX = x; currentX <= x + width; currentX += this.cellSize) {
      ctx.moveTo(currentX + 0.5, y);
      ctx.lineTo(currentX + 0.5, y + height);
    }

    // Горизонтальные линии
    for (let currentY = y; currentY <= y + height; currentY += this.cellSize) {
      ctx.moveTo(x, currentY + 0.5);
      ctx.lineTo(x + width, currentY + 0.5);
    }
    ctx.stroke();

    // Рамка поля
    ctx.strokeStyle = this.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);

    ctx.restore();
  }
}