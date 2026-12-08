import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import DataGrid from './DataGrid.svelte';

const numOfRows = 10;
const testRowData = [...new Array(numOfRows)].map((_, i) => ({ id: i, name: `test ${i}` }));

vi.stubGlobal(
  'ResizeObserver',
  vi.fn(() => ({
    disconnect: vi.fn(),
    observe: vi.fn(),
    unobserve: vi.fn(),
  })),
);

// jsdom does not implement PointerEvent, which the context menu dispatches when it is shown
vi.stubGlobal('PointerEvent', class PointerEvent extends MouseEvent {});

describe('DataGrid Component', () => {
  beforeAll(() => {
    vi.useFakeTimers();
  });

  afterAll(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  afterEach(() => {
    cleanup();
  });

  it('Should render all the rows', async () => {
    const { container } = render(DataGrid, {
      columnDefs: [
        {
          field: 'name',
          headerName: 'Name',
        },
      ],
      rowData: testRowData,
    });

    expect(container.querySelectorAll('.ag-center-cols-container .ag-row')).toHaveLength(numOfRows);
  });

  it('Should highlight the correctly selected rows on initialization', async () => {
    const { container } = render(DataGrid, {
      columnDefs: [
        {
          field: 'name',
          headerName: 'Name',
        },
      ],
      rowData: testRowData,
      rowSelection: 'multiple',
      selectedRowIds: [1, 2, 3],
    });

    expect(container.querySelectorAll('.ag-center-cols-container .ag-row.ag-row-selected')).toHaveLength(3);
  });

  it('Should highlight the correctly selected rows through user interaction', async () => {
    const { container } = render(DataGrid, {
      columnDefs: [
        {
          field: 'name',
          headerName: 'Name',
        },
      ],
      rowData: testRowData,
      rowSelection: 'multiple',
    });

    expect(container.querySelectorAll('.ag-center-cols-container .ag-row.ag-row-selected')).toHaveLength(0);

    await fireEvent.click(container.querySelectorAll('.ag-center-cols-container .ag-row')[0]);

    expect(container.querySelectorAll('.ag-center-cols-container .ag-row.ag-row-selected')).toHaveLength(1);

    await fireEvent.click(container.querySelectorAll('.ag-center-cols-container .ag-row')[2], { shiftKey: true });

    expect(container.querySelectorAll('.ag-center-cols-container .ag-row.ag-row-selected')).toHaveLength(3);
  });

  it('Should indicate that the row that was selected last is indicated as the current selected row', async () => {
    const { container } = render(DataGrid, {
      columnDefs: [
        {
          field: 'name',
          headerName: 'Name',
        },
      ],
      rowData: testRowData,
      rowSelection: 'multiple',
    });

    expect(container.querySelectorAll('.ag-center-cols-container .ag-row.ag-row-selected')).toHaveLength(0);

    await fireEvent.click(container.querySelectorAll('.ag-center-cols-container .ag-row')[2]);
    await fireEvent.click(container.querySelectorAll('.ag-center-cols-container .ag-row')[0], {
      bubbles: true,
      shiftKey: true,
    });

    expect(container.querySelectorAll('.ag-center-cols-container .ag-row.ag-row-selected')).toHaveLength(3);

    await vi.runOnlyPendingTimers();

    expect(
      container.querySelector('.ag-center-cols-container .ag-row.ag-row-selected.ag-current-row-selected'),
    ).not.toBeNull();
  });

  it('Should open the context menu when right clicking a grid with no rows if enabled for empty space', async () => {
    const { container } = render(DataGrid, {
      columnDefs: [
        {
          field: 'name',
          headerName: 'Name',
        },
      ],
      rowData: [],
      showContextMenuOnEmptySpace: true,
      useCustomContextMenu: true,
    });

    expect(container.querySelectorAll('.ag-center-cols-container .ag-row')).toHaveLength(0);
    expect(document.querySelector('[data-testid="context-menu"]')).toBeNull();

    await fireEvent.contextMenu(container.querySelector('.ag-center-cols-viewport') as Element);

    expect(document.querySelector('[data-testid="context-menu"]')).not.toBeNull();
  });

  it('Should open the context menu when right clicking the space below the rows if enabled for empty space', async () => {
    const { container } = render(DataGrid, {
      columnDefs: [
        {
          field: 'name',
          headerName: 'Name',
        },
      ],
      rowData: testRowData,
      showContextMenuOnEmptySpace: true,
      useCustomContextMenu: true,
    });

    await fireEvent.contextMenu(container.querySelector('.ag-center-cols-viewport') as Element);

    expect(document.querySelector('[data-testid="context-menu"]')).not.toBeNull();
  });

  it('Should not open the context menu when right clicking the empty space of a grid by default', async () => {
    const { container } = render(DataGrid, {
      columnDefs: [
        {
          field: 'name',
          headerName: 'Name',
        },
      ],
      rowData: [],
      useCustomContextMenu: true,
    });

    await fireEvent.contextMenu(container.querySelector('.ag-center-cols-viewport') as Element);

    expect(document.querySelector('[data-testid="context-menu"]')).toBeNull();
  });

  it('Should not open the context menu on empty space when the custom context menu is not in use', async () => {
    const { container } = render(DataGrid, {
      columnDefs: [
        {
          field: 'name',
          headerName: 'Name',
        },
      ],
      rowData: [],
      showContextMenuOnEmptySpace: true,
    });

    await fireEvent.contextMenu(container.querySelector('.ag-center-cols-viewport') as Element);

    expect(document.querySelector('[data-testid="context-menu"]')).toBeNull();
  });
});
