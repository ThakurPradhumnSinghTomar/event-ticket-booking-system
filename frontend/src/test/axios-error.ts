import { AxiosError, AxiosHeaders } from "axios";

/** Builds a real AxiosError for a server response with the given body. */
export function axiosErrorWithResponse(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() };

  return new AxiosError(
    `Request failed with status code ${status}`,
    AxiosError.ERR_BAD_REQUEST,
    config,
    {},
    { status, statusText: "", headers: {}, config, data },
  );
}

/** Builds a real AxiosError for a request that never got a response. */
export function axiosNetworkError() {
  return new AxiosError("Network Error", AxiosError.ERR_NETWORK);
}
