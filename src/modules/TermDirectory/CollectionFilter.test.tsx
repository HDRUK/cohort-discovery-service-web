import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CollectionFilter from "./CollectionFilter";
import { DefaultProvider } from "@/providers/DefaultProvider";
import { getMockCollection } from "@/test/fixtures/collections";
import {
  SessionData,
  SessionDataProvider,
} from "@/contexts/SessionDataContext";
import { HdrukUiProvider } from "@hdruk/ui";
import { siteTheme } from "@/config/theme";
import { createPendingNavigation } from "@/utils/pendingNavigation";

const mockReplace = jest.fn();
let mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/term-directory",
  useRouter: () => ({
    push: jest.fn(),
    replace: mockReplace,
  }),
}));

const collections = [
  getMockCollection({ id: 1, pid: "col-pid-1", name: "Test Dataset Alpha" }),
  getMockCollection({ id: 2, pid: "col-pid-2", name: "Test Dataset Beta" }),
];

const renderComponent = () =>
  render(
    <DefaultProvider>
      <HdrukUiProvider theme={siteTheme}>
        <SessionDataProvider
          value={{ userCollections: collections } as unknown as SessionData}
        >
          <CollectionFilter />
        </SessionDataProvider>
      </HdrukUiProvider>
    </DefaultProvider>,
  );

const openPopover = async () =>
  userEvent.click(screen.getByRole("button", { name: /^Filter by collection/ }));

describe("CollectionFilter", () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockSearchParams = new URLSearchParams();
  });

  it("writes a checked collection to the URL and restarts at page 1", async () => {
    renderComponent();

    await openPopover();
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Test Dataset Beta" }),
    );

    expect(mockReplace).toHaveBeenCalledWith("?collections=col-pid-2&page=1");
  });

  it("ticks the collection straight away, before the filtered terms have loaded", async () => {
    const navigation = createPendingNavigation();
    mockReplace.mockImplementationOnce(() => navigation.start());
    render(
      <DefaultProvider>
        <HdrukUiProvider theme={siteTheme}>
          <SessionDataProvider
            value={{ userCollections: collections } as unknown as SessionData}
          >
            <CollectionFilter />
          </SessionDataProvider>
          <navigation.PendingRouter />
        </HdrukUiProvider>
      </DefaultProvider>,
    );

    await openPopover();
    await act(async () =>
      fireEvent.click(
        screen.getByRole("checkbox", { name: "Test Dataset Beta" }),
      ),
    );

    expect(
      screen.getByRole("checkbox", { name: "Test Dataset Beta" }),
    ).toBeChecked();
  });

  it("shows every collection again after reopening, so a stale search doesn't hide what's available", async () => {
    renderComponent();

    await openPopover();
    await userEvent.type(screen.getByRole("searchbox"), "Alpha");
    await waitFor(() =>
      expect(
        screen.queryByRole("checkbox", { name: "Test Dataset Beta" }),
      ).not.toBeInTheDocument(),
    );

    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("searchbox")).not.toBeInTheDocument(),
    );
    await openPopover();

    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(
      screen.getByRole("checkbox", { name: "Test Dataset Alpha" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("checkbox", { name: "Test Dataset Beta" }),
    ).toBeInTheDocument();
  });

  it("removes the param when the last collection is unchecked", async () => {
    mockSearchParams = new URLSearchParams("collections=col-pid-1");
    renderComponent();

    await openPopover();
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Test Dataset Alpha" }),
    );

    expect(mockReplace).toHaveBeenCalledWith("?page=1");
  });

  // Voice-control users activate controls by saying the text they see, so
  // the chip's name must include its visible "All" / "N Selected" text.
  it("includes the visible selection text in the chip's accessible name", () => {
    renderComponent();
    expect(
      screen.getByRole("button", { name: "Filter by collection: All" }),
    ).toBeInTheDocument();
  });

  it("names the selected count once collections are chosen", () => {
    mockSearchParams = new URLSearchParams("collections=col-pid-1,col-pid-2");
    renderComponent();
    expect(
      screen.getByRole("button", { name: "Filter by collection: 2 Selected" }),
    ).toBeInTheDocument();
  });
});
