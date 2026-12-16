/** An immutable grid of dark and light modules. Linear barcodes have a height of 1. */
export class BarcodeMatrix {
	private constructor(
		readonly width: number,
		readonly height: number,
		private readonly cells: Uint8Array,
	) {}

	static fromRows(rows: readonly (readonly boolean[])[]): BarcodeMatrix {
		const height = rows.length;
		const width = rows[0]?.length ?? 0;
		const cells = new Uint8Array(width * height);

		rows.forEach((row, y) => {
			if (row.length !== width) {
				throw new RangeError('Every row of a barcode matrix must have the same length.');
			}

			row.forEach((dark, x) => {
				cells[y * width + x] = Number(dark);
			});
		});

		return new BarcodeMatrix(width, height, cells);
	}

	isDark(x: number, y: number): boolean {
		return this.cells[y * this.width + x] === 1;
	}

	/** Rows as text, `#` for dark and `.` for light. Handy for tests and debugging. */
	toStrings(dark = '#', light = '.'): string[] {
		const rows: string[] = [];

		for (let y = 0; y < this.height; y++) {
			let row = '';

			for (let x = 0; x < this.width; x++) {
				row += this.symbol(x, y, dark, light);
			}

			rows.push(row);
		}

		return rows;
	}

	private symbol(x: number, y: number, dark: string, light: string): string {
		if (this.isDark(x, y)) {
			return dark;
		}

		return light;
	}
}
