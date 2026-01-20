import { BaseComponent } from '../../core/BaseComponent.js';

export class Honeycomb extends BaseComponent {
    constructor(elementId, options = {}) {
        super(elementId);
        this.options = {
            cells: [],
            cellWidth: 100, // Reduced from 150
            cellHeight: 84, // Reduced from 126
            horizontalSpacing: 10,
            verticalSpacing: 8,
            svgAspectRatio: 400 / 336,
            ...options
        };
        this.cells = this.options.cells.length > 0 ? this.options.cells : this.generateDefaultCells();
        this.init();
    }

    generateDefaultCells() {
        const cells = [];
        const count = this.options.cellCount;
        for (let i = 1; i <= count; i++) {
            cells.push({
                id: i,
                label: `Cell ${i}`,
                link: '#',
                image: null
            });
        }
        return cells;
    }

    calculateHexagonClipPath() {
        return `polygon(49% 0%, 84% 25%, 85% 74%, 49% 100%, 13% 75%, 13% 27%)`;
    }

    // Create honeycomb pattern with specified layout
    calculateHoneycombLayout() {
        const positions = [];
        const { cellWidth, cellHeight, horizontalSpacing, verticalSpacing } = this.options;

        const baseSpacingX = cellWidth + horizontalSpacing;
        const baseSpacingY = cellHeight * 0.73 + verticalSpacing;

        // A Shape (11 cells) - Uses standard grid logic
        const aCoords = [
            { col: 3, row: 0 },                         // Top
            { col: 2, row: 1 }, { col: 3, row: 1 },       // Upper sides
            { col: 2, row: 2 }, { col: 4, row: 2 },       // Middle sides
            { col: 1, row: 3 }, { col: 2, row: 3 }, { col: 3, row: 3 }, { col: 4, row: 3 }, // Crossbar
            { col: 1, row: 4 }, { col: 5, row: 4 }        // Legs
        ];

        // H Shape (12 cells) - Manual coordinates for straight vertical lines
        // We use a fixed X position for the legs to avoid the zigzag
        const hLeftX = 6;
        const hRightX = 8.5; // Reduced from 9 to 8.5 to squeeze the H

        const hCoords = [
            // Left Leg (Straight vertical line)
            { xCol: hLeftX, row: 0 },
            { xCol: hLeftX, row: 1 },
            { xCol: hLeftX, row: 2 },
            { xCol: hLeftX, row: 3 },
            { xCol: hLeftX, row: 4 },

            // Crossbar (Horizontal)
            { xCol: 6.8, row: 2 }, // Adjusted for narrower width
            { xCol: 7.7, row: 2 }, // Adjusted for narrower width

            // Right Leg (Straight vertical line)
            { xCol: hRightX, row: 0 },
            { xCol: hRightX, row: 1 },
            { xCol: hRightX, row: 2 },
            { xCol: hRightX, row: 3 },
            { xCol: hRightX, row: 4 }
        ];

        const allCoords = [...aCoords, ...hCoords];

        // Map cells to coordinates
        for (let i = 0; i < Math.min(this.cells.length, allCoords.length); i++) {
            let x, y;

            if (i < 11) {
                // A Shape: Use standard grid logic with row parity offset
                const xOffset = (allCoords[i].row % 2 === 1) ? baseSpacingX * 0.5 : 0;
                x = allCoords[i].col * baseSpacingX + xOffset;
                y = allCoords[i].row * baseSpacingY;
            } else {
                // H Shape: Use manual X column directly (no parity offset)
                // This forces the cells into a straight vertical line
                x = allCoords[i].xCol * baseSpacingX;
                y = allCoords[i].row * baseSpacingY;
            }

            positions.push({ index: i, x, y });
        }

        // Normalize positions to center the pattern within the container
        if (positions.length > 0) {
            const minX = Math.min(...positions.map(p => p.x));
            const minY = Math.min(...positions.map(p => p.y));

            positions.forEach(p => {
                p.x -= minX;
                p.y -= minY;
            });
        }

        return positions;
    }

    init() {
        if (!this.element) {
            console.error('Honeycomb element not found');
            return;
        }
        this.render(this.getTemplate());
        // Call handleResize immediately to set initial correct dimensions based on screen width
        this.handleResize();
        window.addEventListener('resize', () => this.handleResize());
    }

    handleResize() {
        const width = window.innerWidth;

        if (width <= 480) {
            this.options.cellWidth = 40; // Balanced size
            this.options.cellHeight = 34;
            this.options.horizontalSpacing = -2; // Slight overlap
            this.options.verticalSpacing = -1;
        } else if (width <= 768) {
            this.options.cellWidth = 65; // Reduced from 100
            this.options.cellHeight = 55; // Reduced from 84
            this.options.horizontalSpacing = 7;
            this.options.verticalSpacing = 6;
        } else if (width <= 1024) {
            this.options.cellWidth = 80; // Reduced from 120
            this.options.cellHeight = 67; // Reduced from 101
            this.options.horizontalSpacing = 9;
            this.options.verticalSpacing = 7;
        } else {
            this.options.cellWidth = 100; // Reduced from 150
            this.options.cellHeight = 84; // Reduced from 126
            this.options.horizontalSpacing = 10;
            this.options.verticalSpacing = 8;
        }

        this.applyPositions();
        this.applyImageClipping();
    }

    applyPositions() {
        const cells = this.element.querySelectorAll('.honeycomb .cell');
        const positions = this.calculateHoneycombLayout();

        positions.forEach(pos => {
            if (cells[pos.index]) {
                cells[pos.index].style.position = 'absolute';
                cells[pos.index].style.left = `${pos.x}px`;
                cells[pos.index].style.top = `${pos.y}px`;
                // Explicitly set size to ensure JS and CSS are synced
                cells[pos.index].style.width = `${this.options.cellWidth}px`;
                cells[pos.index].style.height = `${this.options.cellHeight}px`;
            }
        });

        const maxY = Math.max(...positions.map(p => p.y)) + this.options.cellHeight;
        const maxX = Math.max(...positions.map(p => p.x)) + this.options.cellWidth;

        const container = this.element.querySelector('.honeycomb');
        if (container) {
            container.style.height = `${maxY + 40}px`;
            container.style.width = `${maxX}px`;
        }
    }

    applyImageClipping() {
        const imageCells = this.element.querySelectorAll('.honeycomb .cell .content[style*="background-image"]');
        const clipPath = this.calculateHexagonClipPath();

        imageCells.forEach(cell => {
            cell.style.clipPath = clipPath;
        });
    }

    getTemplate() {
        return `
            <div class="honeycomb">
                ${this.cells.map((cell) => `
                    <div class="cell" data-cell-id="${cell.id}">
                        <div class="cell-inner">
                            <a class="content" href="${cell.link}" ${cell.image ? `style="background-image: url('${cell.image}'); background-size: cover; background-position: center;"` : ''}>
                                <span>${cell.label}</span>
                            </a>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }
}