export class ApplicationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends ApplicationError {
  constructor(message = "Không tìm thấy thư viện") {
    super(message, 404);
  }
}
export class ForbiddenError extends ApplicationError {
  constructor(message = "Bạn không có quyền thao tác trên thư viện này") {
    super(message, 403);
  }
}
export class BadRequestError extends ApplicationError {
  constructor(message: string) {
    super(message, 400);
  }
}
