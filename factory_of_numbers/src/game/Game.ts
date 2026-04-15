import { Grid } from './Grid';

type Tool = 'source' | null;

interface HoveredCell {
  col: number;
  row: number;
  x: number;
  y: number;
}

interface PlacedBuilding {
  id: string;
  type: 'source';
  col: number;
  row: number;
  x: number;
  y: number;
}

interface Point {
  x: number;
  y: number;
}

interface ToolbarButton {
  tool: Tool;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  hotkey: string;
}

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animationFrameId: number | null = null;

  private width = 0;
  private height = 0;

  private readonly cellSize = 40;

  private grid: Grid;
  private hoveredCell: HoveredCell | null = null;
  private buildings = new Map<string, PlacedBuilding>();
  private buildingIdCounter = 0;

  private selectedTool: Tool = 'source';

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('2D context is not supported');
    }

    this.canvas = canvas;
    this.ctx = context;

    this.grid = new Grid({
      cellSize: this.cellSize,
      lineColor: 'rgba(220, 235, 255, 0.10)',
      borderColor: 'rgba(220, 235, 255, 0.18)',
      backgroundColor: '#18202b',
    });

    this.handleResize = this.handleResize.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseLeave = this.handleMouseLeave.bind(this);
    this.handleCanvasClick = this.handleCanvasClick.bind(this);
    this.handleCanvasRightClick = this.handleCanvasRightClick.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleContextMenu = this.handleContextMenu.bind(this);
    this.loop = this.loop.bind(this);
  }

  start(): void {
    this.handleResize();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);

    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mouseleave', this.handleMouseLeave);
    this.canvas.addEventListener('click', this.handleCanvasClick);
    this.canvas.addEventListener('contextmenu', this.handleCanvasRightClick);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);

    this.loop();
  }

  destroy(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);

    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mouseleave', this.handleMouseLeave);
    this.canvas.removeEventListener('click', this.handleCanvasClick);
    this.canvas.removeEventListener('contextmenu', this.handleCanvasRightClick);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private handleResize(): void {
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = window.innerWidth;
    const cssHeight = window.innerHeight;

    this.canvas.width = Math.floor(cssWidth * dpr);
    this.canvas.height = Math.floor(cssHeight * dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);

    this.width = cssWidth;
    this.height = cssHeight;
  }

  private handleMouseMove(event: MouseEvent): void {
    const mouse = this.getCanvasMousePosition(event);

    if (
      mouse.x < 0 ||
      mouse.y < 0 ||
      mouse.x >= this.width ||
      mouse.y >= this.height
    ) {
      this.hoveredCell = null;
      return;
    }

    const col = Math.floor(mouse.x / this.cellSize);
    const row = Math.floor(mouse.y / this.cellSize);

    this.hoveredCell = {
      col,
      row,
      x: col * this.cellSize,
      y: row * this.cellSize,
    };
  }

  private handleMouseLeave(): void {
    this.hoveredCell = null;
  }

  private handleCanvasClick(event: MouseEvent): void {
    if (event.button !== 0) {
      return;
    }

    const mouse = this.getCanvasMousePosition(event);

    const clickedButton = this.getToolbarButtonAt(mouse.x, mouse.y);
    if (clickedButton) {
      this.selectedTool = clickedButton.tool;
      return;
    }

    if (!this.hoveredCell || this.selectedTool === null) {
      return;
    }

    const key = this.getCellKey(this.hoveredCell.col, this.hoveredCell.row);

    if (this.buildings.has(key)) {
      return;
    }

    if (this.selectedTool === 'source') {
      const building: PlacedBuilding = {
        id: `source-${this.buildingIdCounter++}`,
        type: 'source',
        col: this.hoveredCell.col,
        row: this.hoveredCell.row,
        x: this.hoveredCell.x,
        y: this.hoveredCell.y,
      };

      this.buildings.set(key, building);
    }
  }

  private handleCanvasRightClick(event: MouseEvent): void {
    event.preventDefault();

    if (!this.hoveredCell) {
      return;
    }

    const mouse = this.getCanvasMousePosition(event);
    if (this.getToolbarButtonAt(mouse.x, mouse.y)) {
      return;
    }

    const key = this.getCellKey(this.hoveredCell.col, this.hoveredCell.row);
    this.buildings.delete(key);
  }

  private handleContextMenu(event: MouseEvent): void {
    event.preventDefault();
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.code === 'Digit1') {
      this.selectedTool = 'source';
      return;
    }

    if (event.code === 'Escape') {
      this.selectedTool = null;
    }
  }

  private getCanvasMousePosition(event: MouseEvent): Point {
    const rect = this.canvas.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  private getCellKey(col: number, row: number): string {
    return `${col}:${row}`;
  }

  private isHoveredCellOccupied(): boolean {
    if (!this.hoveredCell) {
      return false;
    }

    return this.buildings.has(
      this.getCellKey(this.hoveredCell.col, this.hoveredCell.row)
    );
  }

  private getToolbarButtons(): ToolbarButton[] {
    const panelX = 24;
    const panelY = 84;
    const buttonWidth = 96;
    const buttonHeight = 72;
    const gap = 12;

    return [
      {
        tool: null,
        x: panelX,
        y: panelY,
        width: buttonWidth,
        height: buttonHeight,
        label: 'Курсор',
        hotkey: 'Esc',
      },
      {
        tool: 'source',
        x: panelX,
        y: panelY + buttonHeight + gap,
        width: buttonWidth,
        height: buttonHeight,
        label: 'Источник',
        hotkey: '1',
      },
    ];
  }

  private getToolbarButtonAt(x: number, y: number): ToolbarButton | null {
    const buttons = this.getToolbarButtons();

    for (const button of buttons) {
      const isInside =
        x >= button.x &&
        x <= button.x + button.width &&
        y >= button.y &&
        y <= button.y + button.height;

      if (isInside) {
        return button;
      }
    }

    return null;
  }

  private loop(): void {
    this.render();
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private render(): void {
    this.clearScreen();
    this.drawBackgroundGlow();
    this.drawField();
    this.drawHoveredCell();
    this.drawBuildings();
    this.drawTitle();
    this.drawToolbar();
    this.drawHintLine();
  }

  private clearScreen(): void {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  private drawBackgroundGlow(): void {
    const gradient = this.ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      100,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) * 0.65
    );

    gradient.addColorStop(0, 'rgba(70, 110, 170, 0.10)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    this.ctx.save();
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.ctx.restore();
  }

  private drawField(): void {
    this.grid.draw(this.ctx, 0, 0, this.width, this.height);
  }

  private drawHoveredCell(): void {
    if (!this.hoveredCell) {
      return;
    }

    const isOccupied = this.isHoveredCellOccupied();
    const canPlace = this.selectedTool !== null && !isOccupied;

    this.ctx.save();

    if (isOccupied) {
      this.ctx.fillStyle = 'rgba(255, 110, 110, 0.16)';
      this.ctx.strokeStyle = 'rgba(255, 160, 160, 0.60)';
    } else if (canPlace) {
      this.ctx.fillStyle = 'rgba(120, 180, 255, 0.18)';
      this.ctx.strokeStyle = 'rgba(180, 220, 255, 0.65)';
    } else {
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
    }

    this.ctx.fillRect(
      this.hoveredCell.x,
      this.hoveredCell.y,
      this.cellSize,
      this.cellSize
    );

    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(
      this.hoveredCell.x + 1,
      this.hoveredCell.y + 1,
      this.cellSize - 2,
      this.cellSize - 2
    );

    this.ctx.restore();
  }

  private drawBuildings(): void {
    for (const building of this.buildings.values()) {
      if (building.type === 'source') {
        this.drawSource(building);
      }
    }
  }

  private drawSource(building: PlacedBuilding): void {
    const padding = 5;
    const size = this.cellSize - padding * 2;

    this.ctx.save();

    this.ctx.fillStyle = '#2d7ff9';
    this.ctx.fillRect(building.x + padding, building.y + padding, size, size);

    this.ctx.strokeStyle = 'rgba(230, 240, 255, 0.85)';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(building.x + padding, building.y + padding, size, size);

    this.ctx.fillStyle = '#f4f8ff';
    this.ctx.font = '700 18px Inter, Arial, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(
      '1',
      building.x + this.cellSize / 2,
      building.y + this.cellSize / 2
    );

    this.ctx.restore();
  }

  private drawTitle(): void {
    this.ctx.save();

    this.ctx.fillStyle = '#e6edf7';
    this.ctx.font = '600 24px Inter, Arial, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'alphabetic';
    this.ctx.fillText('Factory of Numbers', 24, 40);

    this.ctx.restore();
  }

  private drawToolbar(): void {
    const buttons = this.getToolbarButtons();
    const panelX = 16;
    const panelY = 72;
    const panelWidth = 112;
    const panelHeight = 176;

    this.ctx.save();

    this.ctx.fillStyle = 'rgba(10, 14, 20, 0.78)';
    this.ctx.fillRect(panelX, panelY, panelWidth, panelHeight);

    this.ctx.strokeStyle = 'rgba(220, 235, 255, 0.14)';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);

    this.ctx.fillStyle = 'rgba(230, 237, 247, 0.90)';
    this.ctx.font = '600 14px Inter, Arial, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'alphabetic';
    this.ctx.fillText('Инструменты', panelX + 12, panelY + 22);

    for (const button of buttons) {
      const isSelected = this.selectedTool === button.tool;

      this.ctx.fillStyle = isSelected
        ? 'rgba(45, 127, 249, 0.28)'
        : 'rgba(255, 255, 255, 0.04)';
      this.ctx.fillRect(button.x, button.y, button.width, button.height);

      this.ctx.strokeStyle = isSelected
        ? 'rgba(120, 190, 255, 0.85)'
        : 'rgba(220, 235, 255, 0.12)';
      this.ctx.lineWidth = 1.5;
      this.ctx.strokeRect(button.x, button.y, button.width, button.height);

      if (button.tool === null) {
        this.drawCursorButtonIcon(button);
      }

      if (button.tool === 'source') {
        this.drawSourceButtonIcon(button);
      }

      this.ctx.fillStyle = '#e6edf7';
      this.ctx.font = '600 12px Inter, Arial, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'alphabetic';
      this.ctx.fillText(
        button.label,
        button.x + button.width / 2,
        button.y + button.height - 16
      );

      this.ctx.fillStyle = 'rgba(230, 237, 247, 0.62)';
      this.ctx.font = '11px Inter, Arial, sans-serif';
      this.ctx.fillText(
        button.hotkey,
        button.x + button.width / 2,
        button.y + 18
      );
    }

    this.ctx.restore();
  }

  private drawCursorButtonIcon(button: ToolbarButton): void {
    const centerX = button.x + button.width / 2;
    const centerY = button.y + 34;

    this.ctx.save();

    this.ctx.strokeStyle = '#e6edf7';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(centerX - 10, centerY - 10);
    this.ctx.lineTo(centerX + 2, centerY);
    this.ctx.lineTo(centerX - 3, centerY + 2);
    this.ctx.lineTo(centerX + 3, centerY + 12);
    this.ctx.stroke();

    this.ctx.restore();
  }

  private drawSourceButtonIcon(button: ToolbarButton): void {
    const size = 26;
    const x = button.x + (button.width - size) / 2;
    const y = button.y + 22;

    this.ctx.save();

    this.ctx.fillStyle = '#2d7ff9';
    this.ctx.fillRect(x, y, size, size);

    this.ctx.strokeStyle = 'rgba(230, 240, 255, 0.85)';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, size, size);

    this.ctx.fillStyle = '#f4f8ff';
    this.ctx.font = '700 15px Inter, Arial, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('1', x + size / 2, y + size / 2 + 0.5);

    this.ctx.restore();
  }

  private drawHintLine(): void {
    this.ctx.save();

    this.ctx.fillStyle = 'rgba(230, 237, 247, 0.70)';
    this.ctx.font = '13px Inter, Arial, sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'alphabetic';
    this.ctx.fillText('ЛКМ — поставить   •   ПКМ — удалить   •   1 — источник   •   Esc — курсор', 24, this.height - 24);

    this.ctx.restore();
  }
}