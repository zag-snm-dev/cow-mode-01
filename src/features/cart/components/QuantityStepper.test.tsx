import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CART_COPY } from '../content'
import { QuantityStepper } from './QuantityStepper'

const NAME = 'うしのぬいぐるみ'

function getDecrease() {
  return screen.getByRole('button', { name: CART_COPY.decreaseLabel(NAME) })
}

function getIncrease() {
  return screen.getByRole('button', { name: CART_COPY.increaseLabel(NAME) })
}

describe('QuantityStepper', () => {
  it('ボタンは、商品名つきで読み上げる', () => {
    render(<QuantityStepper name={NAME} quantity={3} onChange={vi.fn()} />)

    expect(getDecrease()).toHaveAccessibleName('うしのぬいぐるみの数量を減らす')
    expect(getIncrease()).toHaveAccessibleName('うしのぬいぐるみの数量を増やす')
  })

  it('数量を表示する', () => {
    render(<QuantityStepper name={NAME} quantity={3} onChange={vi.fn()} />)

    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('「+」で、数量を1つ増やした値を渡す', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<QuantityStepper name={NAME} quantity={3} onChange={onChange} />)

    await user.click(getIncrease())

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(4)
  })

  it('「−」で、数量を1つ減らした値を渡す', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<QuantityStepper name={NAME} quantity={3} onChange={onChange} />)

    await user.click(getDecrease())

    expect(onChange).toHaveBeenCalledWith(2)
  })

  it('途中の数量では、両方とも押せる', () => {
    render(<QuantityStepper name={NAME} quantity={2} onChange={vi.fn()} />)

    expect(getDecrease()).toBeEnabled()
    expect(getIncrease()).toBeEnabled()
  })

  it('1のとき、「−」は押せない(0個にはできない)', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<QuantityStepper name={NAME} quantity={1} onChange={onChange} />)

    expect(getDecrease()).toBeDisabled()
    expect(getIncrease()).toBeEnabled()
    await user.click(getDecrease())
    expect(onChange).not.toHaveBeenCalled()
  })

  it('99のとき、「+」は押せない', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<QuantityStepper name={NAME} quantity={99} onChange={onChange} />)

    expect(getIncrease()).toBeDisabled()
    expect(getDecrease()).toBeEnabled()
    await user.click(getIncrease())
    expect(onChange).not.toHaveBeenCalled()
  })

  it('disabled のとき、両方とも押せない', () => {
    render(<QuantityStepper name={NAME} quantity={5} onChange={vi.fn()} disabled />)

    expect(getDecrease()).toBeDisabled()
    expect(getIncrease()).toBeDisabled()
  })

  it('数字の変化を、読み上げる(aria-live)。数量が変わると、読み上げる文も変わる', () => {
    const { rerender } = render(<QuantityStepper name={NAME} quantity={3} onChange={vi.fn()} />)
    const spoken = screen.getByText(CART_COPY.quantitySpoken(NAME, 3))
    expect(spoken.parentElement).toHaveAttribute('aria-live', 'polite')

    rerender(<QuantityStepper name={NAME} quantity={4} onChange={vi.fn()} />)

    expect(screen.getByText(CART_COPY.quantitySpoken(NAME, 4))).toBeInTheDocument()
    expect(screen.queryByText(CART_COPY.quantitySpoken(NAME, 3))).not.toBeInTheDocument()
  })

  it('ボタンは、44px 四方', () => {
    render(<QuantityStepper name={NAME} quantity={3} onChange={vi.fn()} />)

    expect(getDecrease()).toHaveClass('size-11')
    expect(getIncrease()).toHaveClass('size-11')
  })
})
